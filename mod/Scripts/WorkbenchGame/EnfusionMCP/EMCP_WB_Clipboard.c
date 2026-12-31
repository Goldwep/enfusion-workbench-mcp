/**
 * EMCP_WB_Clipboard.c - Clipboard operations handler
 *
 * Actions: copy, cut, paste, pasteAtCursor, duplicate, hasCopied
 * All operate on the current editor selection.
 * Called via NET API TCP protocol: APIFunc = "EMCP_WB_Clipboard"
 */

class EMCP_WB_ClipboardRequest : EMCP_WB_TracedRequest
{
	string action;

	void EMCP_WB_ClipboardRequest()
	{
		RegV("action");
	}
}

class EMCP_WB_ClipboardResponse : EMCP_WB_TracedResponse
{
	string status;
	string message;
	string action;
	bool result;

	void EMCP_WB_ClipboardResponse()
	{
		RegV("status");
		RegV("message");
		RegV("action");
		RegV("result");
	}
}

class EMCP_WB_Clipboard : NetApiHandler
{
	override JsonApiStruct GetRequest()
	{
		return new EMCP_WB_ClipboardRequest();
	}

	//------------------------------------------------------------------------------------------------
	// Mutating clipboard operations: a false return is a failure, not a success with a note.
	static void SetResult(EMCP_WB_ClipboardResponse resp, bool result, string okMsg, string failMsg)
	{
		resp.result = result;
		if (result)
		{
			resp.status = "ok";
			resp.message = okMsg;
		}
		else
		{
			resp.status = "error";
			resp.message = failMsg;
		}
	}

	override JsonApiStruct GetResponse(JsonApiStruct request)
	{
		EMCP_WB_ClipboardRequest req = EMCP_WB_ClipboardRequest.Cast(request);
		EMCP_WB_ClipboardResponse resp = new EMCP_WB_ClipboardResponse();
		resp.action = req.action;

		WorldEditor worldEditor = Workbench.GetModule(WorldEditor);
		if (!worldEditor)
		{
			EMCP_WB_Trace.Mark("EMCP_WB_Clipboard.GetResponse#3d79f999|then");
			resp.status = "error";
			resp.message = "WorldEditor module not available";
			return resp;
		}
		EMCP_WB_Trace.Mark("EMCP_WB_Clipboard.GetResponse#3d79f999|else");

		WorldEditorAPI api = worldEditor.GetApi();
		if (!api)
		{
			EMCP_WB_Trace.Mark("EMCP_WB_Clipboard.GetResponse#224d29ae|then");
			resp.status = "error";
			resp.message = "WorldEditorAPI not available";
			return resp;
		}
		EMCP_WB_Trace.Mark("EMCP_WB_Clipboard.GetResponse#224d29ae|else");
		// A non-null API can hold no world after a failed load (EMCP_WB_Common.NoWorldReason).
		string noWorld = EMCP_WB_Common.NoWorldReason(worldEditor, api);
		if (noWorld != "")
		{
			EMCP_WB_Trace.Mark("EMCP_WB_Clipboard.GetResponse#2df1625e|then");
			resp.status = "error";
			resp.message = "NO_WORLD: " + noWorld + "; nothing was changed - open a world (wb_module setResource)";
			return resp;
		}
		EMCP_WB_Trace.Mark("EMCP_WB_Clipboard.GetResponse#2df1625e|else");

		// cut, paste, pasteAtCursor and duplicate edit the open world: the guard of the W-wave edit
		// handlers (DEC-058, EditApi of EMCP_WB_Entity.c): the project is found, the editor is not in
		// play mode. copy and hasCopied change no entity.
		if (req.action == "cut" || req.action == "paste" || req.action == "pasteAtCursor" || req.action == "duplicate")
		{
			EMCP_WB_Trace.Mark("EMCP_WB_Clipboard.GetResponse#9a416d32|then");
			if (!EMCP_WB_Guard.IsProjectFound())
			{
				resp.status = "error";
				string projectWhy = EMCP_WB_Guard.ProjectWhy();
				resp.message = EMCP_WB_Guard.NOT_IN_PROJECT + ": mutating actions need the handlers installed in the open project: " + projectWhy + "; nothing was changed - " + EMCP_WB_Guard.ProjectNextStep(projectWhy);
				return resp;
			}
			if (api.IsGameMode())
			{
				resp.status = "error";
				resp.message = "WRONG_MODE: the World Editor is in play mode; nothing was changed - stop play first (wb_world stop)";
				return resp;
			}
		}
		else
		{
			EMCP_WB_Trace.Mark("EMCP_WB_Clipboard.GetResponse#9a416d32|else");
		}

		if (req.action == "copy")
		{
			SetResult(resp, api.CopySelectedEntities(), "Selected entities copied", "CopySelectedEntities returned false (nothing selected?)");
		}
		else if (req.action == "cut")
		{
			SetResult(resp, api.CutSelectedEntities(), "Selected entities cut", "CutSelectedEntities returned false (nothing selected?)");
		}
		else if (req.action == "paste")
		{
			SetResult(resp, api.PasteEntities(), "Entities pasted at original position", "PasteEntities returned false (nothing copied?)");
		}
		else if (req.action == "pasteAtCursor")
		{
			SetResult(resp, api.PasteEntitiesAtMouseCursorPos(), "Entities pasted at mouse cursor position", "PasteEntitiesAtMouseCursorPos returned false (nothing copied, or cursor not over the viewport?)");
		}
		else if (req.action == "duplicate")
		{
			SetResult(resp, api.DuplicateSelectedEntities(), "Selected entities duplicated", "DuplicateSelectedEntities returned false (nothing selected?)");
		}
		else if (req.action == "hasCopied")
		{
			// Query, not a mutation: an empty clipboard is a valid answer, not an error.
			resp.result = api.HasCopiedEntities();
			resp.status = "ok";
			if (resp.result)
				resp.message = "Clipboard has copied entities";
			else
				resp.message = "Clipboard is empty";
		}
		else
		{
			resp.status = "error";
			resp.message = "Unknown action: " + req.action + ". Valid: copy, cut, paste, pasteAtCursor, duplicate, hasCopied";
		}

		return resp;
	}
}
