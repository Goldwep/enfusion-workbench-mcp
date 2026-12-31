/**
 * EMCP_WB_ExecuteAction.c - Generic menu action executor
 *
 * Executes a World Editor menu action by path, when the path is on the allow-list compiled into
 * EMCP_WB_ActionAllowList.c and holds no denied word or label (the gate EMCP_WB_Module action keeps);
 * a dialog opener ("...") and play mode are refused. menuPath is comma-separated, e.g. "Window,Hierarchy"
 * Called via NET API TCP protocol: APIFunc = "EMCP_WB_ExecuteAction"
 */

class EMCP_WB_ExecuteActionRequest : EMCP_WB_TracedRequest
{
	string menuPath;

	void EMCP_WB_ExecuteActionRequest()
	{
		RegV("menuPath");
	}
}

class EMCP_WB_ExecuteActionResponse : EMCP_WB_TracedResponse
{
	string status;
	string menuPath;
	string message;
	// Set with status "refused" only (wb_menu's shapeRun reads code and nextStep).
	string code;
	string nextStep;

	void EMCP_WB_ExecuteActionResponse()
	{
		RegV("status");
		RegV("menuPath");
		RegV("message");
		RegV("code");
		RegV("nextStep");
	}

	void Refuse(string refuseCode, string refuseMessage, string refuseNext)
	{
		status = "refused";
		code = refuseCode;
		message = refuseMessage;
		nextStep = refuseNext;
	}
}

class EMCP_WB_ExecuteAction : NetApiHandler
{
	override JsonApiStruct GetRequest()
	{
		return new EMCP_WB_ExecuteActionRequest();
	}

	override JsonApiStruct GetResponse(JsonApiStruct request)
	{
		EMCP_WB_ExecuteActionRequest req = EMCP_WB_ExecuteActionRequest.Cast(request);
		EMCP_WB_ExecuteActionResponse resp = new EMCP_WB_ExecuteActionResponse();
		resp.menuPath = req.menuPath;

		if (req.menuPath == "")
		{
			resp.status = "error";
			resp.message = "menuPath parameter required (comma-separated, e.g. 'Edit,Select All')";
			return resp;
		}

		// Split menuPath on commas and trim each segment.
		// string.Trim() returns a NEW string (proto external string Trim()); it does not modify
		// the receiver - the trimmed value must be assigned back. (TrimInPlace() is the in-place variant.)
		array<string> rawParts = {};
		req.menuPath.Split(",", rawParts, true);

		array<string> parts = {};
		for (int i = 0; i < rawParts.Count(); i++)
		{
			string part = rawParts[i].Trim();
			if (part.Length() > 0)
				parts.Insert(part);
		}

		if (parts.Count() == 0)
		{
			EMCP_WB_Trace.Mark("EMCP_WB_ExecuteAction.GetResponse#67c4db4f|then");
			resp.status = "error";
			resp.message = "menuPath resolved to empty array";
			return resp;
		}
		EMCP_WB_Trace.Mark("EMCP_WB_ExecuteAction.GetResponse#67c4db4f|else");

		// The handler keeps the same gate as EMCP_WB_Module action, so a NET API client that is not
		// wb_menu (another server build, a script) cannot press a menu item wb_menu would refuse:
		// a dialog opener, a denied word or label, a path off the compiled allow-list. All of these
		// are checked before GetModule (which opens a closed World Editor, DEC-053).
		string lastSegment = parts.Get(parts.Count() - 1);
		if (lastSegment.EndsWith("..."))
		{
			EMCP_WB_Trace.Mark("EMCP_WB_ExecuteAction.GetResponse#94874492|then");
			resp.Refuse("MODAL_HAZARD", "'" + lastSegment + "' opens a dialog; nothing was sent", "press it by hand in Workbench");
			return resp;
		}
		EMCP_WB_Trace.Mark("EMCP_WB_ExecuteAction.GetResponse#94874492|else");
		string deniedWhy = "";
		string denied = EMCP_WB_ModuleUtil.DeniedSegment(parts, deniedWhy);
		if (denied != "")
		{
			EMCP_WB_Trace.Mark("EMCP_WB_ExecuteAction.GetResponse#757952a6|then");
			resp.Refuse("NOT_ALLOWLISTED", "segment '" + denied + "' " + deniedWhy, "nothing was sent; a human runs this menu item");
			return resp;
		}
		EMCP_WB_Trace.Mark("EMCP_WB_ExecuteAction.GetResponse#757952a6|else");
		if (!EMCP_WB_ModuleUtil.PathAllowed(parts))
		{
			EMCP_WB_Trace.Mark("EMCP_WB_ExecuteAction.GetResponse#5327a7cb|then");
			resp.Refuse("NOT_ALLOWLISTED", "the menu path is not on the allow-list compiled into EMCP_WB_ActionAllowList.c (" + EMCP_WB_ActionAllowList.Count().ToString() + " entries)", "nothing was sent; main adds a path to policy.json execute_action.allow_list and regenerates");
			return resp;
		}
		EMCP_WB_Trace.Mark("EMCP_WB_ExecuteAction.GetResponse#5327a7cb|else");
		// The project check of the W-wave edit handlers (EMCP_WB_Guard), also before GetModule.
		if (!EMCP_WB_Guard.IsProjectFound())
		{
			EMCP_WB_Trace.Mark("EMCP_WB_ExecuteAction.GetResponse#77eb97e2|then");
			string projectWhy = EMCP_WB_Guard.ProjectWhy();
			resp.Refuse(EMCP_WB_Guard.NOT_IN_PROJECT, "menu actions need the handlers installed in the open project: " + projectWhy + "; nothing was sent", EMCP_WB_Guard.ProjectNextStep(projectWhy));
			return resp;
		}
		EMCP_WB_Trace.Mark("EMCP_WB_ExecuteAction.GetResponse#77eb97e2|else");

		WorldEditor worldEditor = Workbench.GetModule(WorldEditor);
		if (!worldEditor)
		{
			EMCP_WB_Trace.Mark("EMCP_WB_ExecuteAction.GetResponse#3d79f999|then");
			resp.status = "error";
			resp.message = "WorldEditor module not available";
			return resp;
		}
		EMCP_WB_Trace.Mark("EMCP_WB_ExecuteAction.GetResponse#3d79f999|else");

		// Play mode: a menu item runs in edit mode only (wb_menu's WRONG_MODE). IsGameMode is asked
		// only once a world is loaded (EMCP_WB_Common.NoWorldReason); with no world the item runs as before.
		WorldEditorAPI api = worldEditor.GetApi();
		if (EMCP_WB_Common.NoWorldReason(worldEditor, api) == "")
		{
			EMCP_WB_Trace.Mark("EMCP_WB_ExecuteAction.GetResponse#f5ad9fc6|then");
			if (api.IsGameMode())
			{
				resp.Refuse("WRONG_MODE", "the World Editor is in play mode; a menu item runs in edit mode only", "wb_stop, then repeat the call");
				return resp;
			}
		}
		else
		{
			EMCP_WB_Trace.Mark("EMCP_WB_ExecuteAction.GetResponse#f5ad9fc6|else");
		}

		bool result = worldEditor.ExecuteAction(parts);
		if (result)
		{
			resp.status = "ok";
			resp.message = "Action executed successfully";
		}
		else
		{
			resp.status = "error";
			resp.message = "ExecuteAction returned false (menu path not found or action unavailable in current mode)";
		}

		return resp;
	}
}
