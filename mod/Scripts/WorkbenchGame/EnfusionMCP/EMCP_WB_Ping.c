/**
 * EMCP_WB_Ping.c - Health check handler for EnfusionMCP Workbench bridge
 *
 * Returns status, the current editor mode (edit, play, no_world or no_world_editor) and buildStamp: the digest of the handler
 * set this bundle was built from (EMCP_WB_BuildStamp.c, written by scripts/build-stamp.ts), which
 * the server compares with its own bundle (client.ts checkBuildStamp).
 * Called via NET API TCP protocol: APIFunc = "EMCP_WB_Ping"
 */

class EMCP_WB_PingRequest : EMCP_WB_TracedRequest
{
	//! The one action is "ping"; the key is optional (1.x clients send no parameters).
	string action;

	void EMCP_WB_PingRequest()
	{
		RegV("action");
	}
}

class EMCP_WB_PingResponse : EMCP_WB_TracedResponse
{
	string status;
	string mode;
	string message;
	string buildStamp;

	void EMCP_WB_PingResponse()
	{
		RegV("status");
		RegV("mode");
		RegV("message");
		RegV("buildStamp");
	}
}

class EMCP_WB_Ping : NetApiHandler
{
	override JsonApiStruct GetRequest()
	{
		return new EMCP_WB_PingRequest();
	}

	override JsonApiStruct GetResponse(JsonApiStruct request)
	{
		EMCP_WB_PingResponse resp = new EMCP_WB_PingResponse();
		resp.buildStamp = EMCP_WB_BuildStamp.VALUE;

		WorldEditor worldEditor = Workbench.GetModule(WorldEditor);
		if (!worldEditor)
		{
			resp.status = "ok";
			resp.mode = "no_world_editor";
			resp.message = "EnfusionMCP Workbench bridge active (no WorldEditor module)";
			return resp;
		}

		// A null API, or an API with no world loaded (EMCP_WB_Common.NoWorldReason), is no world, not
		// play mode; the API stays available while the world plays (DEC-055), so play comes from
		// IsGameMode, asked only past the no-world check. Same vocabulary as EMCP_WB_GetState.
		WorldEditorAPI api = worldEditor.GetApi();
		string noWorld = EMCP_WB_Common.NoWorldReason(worldEditor, api);
		resp.status = "ok";
		if (noWorld != "")
		{
			resp.mode = "no_world";
			resp.message = "EnfusionMCP Workbench bridge active (no world open: " + noWorld + ")";
		}
		else if (api.IsGameMode())
		{
			resp.mode = "play";
			resp.message = "EnfusionMCP Workbench bridge active (play mode)";
		}
		else
		{
			resp.mode = "edit";
			resp.message = "EnfusionMCP Workbench bridge active";
		}

		return resp;
	}
}
