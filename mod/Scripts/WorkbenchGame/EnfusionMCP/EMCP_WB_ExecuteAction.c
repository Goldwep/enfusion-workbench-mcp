/**
 * EMCP_WB_ExecuteAction.c - Generic menu action executor
 *
 * Executes a World Editor menu action by path, when the path is on the allow-list compiled into
 * EMCP_WB_ActionAllowList.c and holds no denied word or label (the gate EMCP_WB_Module action keeps);
 * a dialog opener ("...") and play mode are refused. menuPath is comma-separated, e.g. "Window,Hierarchy"
 * Called via NET API TCP protocol: APIFunc = "EMCP_WB_ExecuteAction"
 */

class EMCP_WB_ExecuteActionRequest : JsonApiStruct
{
	string menuPath;

	void EMCP_WB_ExecuteActionRequest()
	{
		RegV("menuPath");
	}
}

class EMCP_WB_ExecuteActionResponse : JsonApiStruct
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
			resp.status = "error";
			resp.message = "menuPath resolved to empty array";
			return resp;
		}

		// The handler keeps the same gate as EMCP_WB_Module action, so a NET API client that is not
		// wb_menu (another server build, a script) cannot press a menu item wb_menu would refuse:
		// a dialog opener, a denied word or label, a path off the compiled allow-list. All of these
		// are checked before GetModule (which opens a closed World Editor, DEC-053).
		string lastSegment = parts.Get(parts.Count() - 1);
		if (lastSegment.EndsWith("..."))
		{
			resp.Refuse("MODAL_HAZARD", "'" + lastSegment + "' opens a dialog; nothing was sent", "press it by hand in Workbench");
			return resp;
		}
		string deniedWhy = "";
		string denied = EMCP_WB_ModuleUtil.DeniedSegment(parts, deniedWhy);
		if (denied != "")
		{
			resp.Refuse("NOT_ALLOWLISTED", "segment '" + denied + "' " + deniedWhy, "nothing was sent; a human runs this menu item");
			return resp;
		}
		if (!EMCP_WB_ModuleUtil.PathAllowed(parts))
		{
			resp.Refuse("NOT_ALLOWLISTED", "the menu path is not on the allow-list compiled into EMCP_WB_ActionAllowList.c (" + EMCP_WB_ActionAllowList.Count().ToString() + " entries)", "nothing was sent; main adds a path to policy.json execute_action.allow_list and regenerates");
			return resp;
		}
		// The project check of the W-wave edit handlers (EMCP_WB_Guard), also before GetModule.
		if (!EMCP_WB_Guard.IsProjectFound())
		{
			resp.Refuse(EMCP_WB_Guard.NOT_IN_PROJECT, "menu actions need the handlers installed in the open project; nothing was sent", "install the handlers in the project you have open");
			return resp;
		}

		WorldEditor worldEditor = Workbench.GetModule(WorldEditor);
		if (!worldEditor)
		{
			resp.status = "error";
			resp.message = "WorldEditor module not available";
			return resp;
		}

		// Play mode: a menu item runs in edit mode only (wb_menu's WRONG_MODE). IsGameMode is asked
		// only once a world is loaded (EMCP_WB_Common.NoWorldReason); with no world the item runs as before.
		WorldEditorAPI api = worldEditor.GetApi();
		if (EMCP_WB_Common.NoWorldReason(worldEditor, api) == "")
		{
			if (api.IsGameMode())
			{
				resp.Refuse("WRONG_MODE", "the World Editor is in play mode; a menu item runs in edit mode only", "wb_stop, then repeat the call");
				return resp;
			}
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
