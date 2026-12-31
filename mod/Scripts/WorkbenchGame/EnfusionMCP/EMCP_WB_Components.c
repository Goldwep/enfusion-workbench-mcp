/**
 * EMCP_WB_Components.c - Component management handler
 *
 * Actions: add, remove, list
 * Called via NET API TCP protocol: APIFunc = "EMCP_WB_Components"
 */

class EMCP_WB_ComponentsRequest : EMCP_WB_TracedRequest
{
	string entityName;
	string action;
	string componentClass;
	int componentIndex;

	void EMCP_WB_ComponentsRequest()
	{
		RegV("entityName");
		RegV("action");
		RegV("componentClass");
		RegV("componentIndex");
		componentIndex = -1;
	}
}

class EMCP_WB_ComponentsResponse : EMCP_WB_TracedResponse
{
	string status;
	string message;
	string entityName;
	string action;
	int componentCount;

	// Component data for list action
	ref array<string> m_aComponentClasses;
	ref array<int> m_aComponentIndices;

	void EMCP_WB_ComponentsResponse()
	{
		RegV("status");
		RegV("message");
		RegV("entityName");
		RegV("action");
		RegV("componentCount");

		m_aComponentClasses = {};
		m_aComponentIndices = {};
	}

	override void OnPack()
	{
		if (m_aComponentClasses.Count() > 0)
		{
			StartArray("components");
			for (int i = 0; i < m_aComponentClasses.Count(); i++)
			{
				StartObject("");
				StoreString("className", m_aComponentClasses[i]);
				StoreInteger("index", m_aComponentIndices[i]);
				EndObject();
			}
			EndArray();
		}
	}
}

class EMCP_WB_Components : NetApiHandler
{
	//------------------------------------------------------------------------------------------------
	override JsonApiStruct GetRequest()
	{
		return new EMCP_WB_ComponentsRequest();
	}

	//------------------------------------------------------------------------------------------------
	override JsonApiStruct GetResponse(JsonApiStruct request)
	{
		EMCP_WB_ComponentsRequest req = EMCP_WB_ComponentsRequest.Cast(request);
		EMCP_WB_ComponentsResponse resp = new EMCP_WB_ComponentsResponse();
		resp.action = req.action;
		resp.entityName = req.entityName;

		if (req.entityName == "")
		{
			resp.status = "error";
			resp.message = "entityName parameter required";
			return resp;
		}

		WorldEditor worldEditor = Workbench.GetModule(WorldEditor);
		if (!worldEditor)
		{
			EMCP_WB_Trace.Mark("EMCP_WB_Components.GetResponse#3d79f999|then");
			resp.status = "error";
			resp.message = "WorldEditor module not available";
			return resp;
		}
		EMCP_WB_Trace.Mark("EMCP_WB_Components.GetResponse#3d79f999|else");

		WorldEditorAPI api = worldEditor.GetApi();
		if (!api)
		{
			EMCP_WB_Trace.Mark("EMCP_WB_Components.GetResponse#224d29ae|then");
			resp.status = "error";
			resp.message = "WorldEditorAPI not available";
			return resp;
		}
		EMCP_WB_Trace.Mark("EMCP_WB_Components.GetResponse#224d29ae|else");
		// A non-null API can hold no world after a failed load (EMCP_WB_Common.NoWorldReason).
		string noWorld = EMCP_WB_Common.NoWorldReason(worldEditor, api);
		if (noWorld != "")
		{
			EMCP_WB_Trace.Mark("EMCP_WB_Components.GetResponse#2df1625e|then");
			resp.status = "error";
			resp.message = "NO_WORLD: " + noWorld + "; nothing was changed - open a world (wb_module setResource)";
			return resp;
		}
		EMCP_WB_Trace.Mark("EMCP_WB_Components.GetResponse#2df1625e|else");

		IEntitySource entSrc = EMCP_WB_Common.FindEntityByName(api, req.entityName);
		if (!entSrc)
		{
			EMCP_WB_Trace.Mark("EMCP_WB_Components.GetResponse#cdaabdc9|then");
			resp.status = "error";
			resp.message = "Entity not found: " + req.entityName;
			return resp;
		}
		EMCP_WB_Trace.Mark("EMCP_WB_Components.GetResponse#cdaabdc9|else");

		// add and remove edit the open world: the guard of the W-wave edit handlers (DEC-058, EditApi
		// of EMCP_WB_Entity.c): the project is found, the editor is not in play mode.
		if (req.action == "add" || req.action == "remove")
		{
			EMCP_WB_Trace.Mark("EMCP_WB_Components.GetResponse#a5bc50d5|then");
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
			EMCP_WB_Trace.Mark("EMCP_WB_Components.GetResponse#a5bc50d5|else");
		}

		if (req.action == "add")
		{
			if (req.componentClass == "")
			{
				resp.status = "error";
				resp.message = "componentClass parameter required for add action";
				return resp;
			}

			api.BeginEntityAction("Add component via NetAPI");
			IEntityComponentSource newComp = api.CreateComponent(entSrc, req.componentClass);
			api.EndEntityAction();

			if (newComp)
			{
				resp.componentCount = entSrc.GetComponentCount();
				resp.status = "ok";
				resp.message = "Component added: " + req.componentClass;
			}
			else
			{
				resp.status = "error";
				resp.message = "CreateComponent returned null for class: " + req.componentClass;
			}
		}
		else if (req.action == "remove")
		{
			int compCount = entSrc.GetComponentCount();

			// Resolution rules:
			//   index given            -> that slot; if a class is ALSO given it must match, else refuse
			//   class only             -> first component of that class
			//   neither                -> error
			// Never deletes a component of a different class than the one requested.
			IEntityComponentSource targetComp = null;
			int targetIndex = -1;

			if (req.componentIndex >= 0)
			{
				if (req.componentIndex >= compCount)
				{
					resp.status = "error";
					resp.message = "componentIndex " + req.componentIndex.ToString() + " out of range (entity has " + compCount.ToString() + " components)";
					return resp;
				}

				targetComp = entSrc.GetComponent(req.componentIndex);
				targetIndex = req.componentIndex;
				if (!targetComp)
				{
					resp.status = "error";
					resp.message = "Component at index " + req.componentIndex.ToString() + " is null";
					return resp;
				}

				if (req.componentClass != "" && targetComp.GetClassName() != req.componentClass)
				{
					resp.status = "error";
					resp.message = "Component at index " + req.componentIndex.ToString() + " is '" + targetComp.GetClassName() + "', not '" + req.componentClass + "' - refusing to remove. Use the list action to find the right index, or omit componentIndex to match by class.";
					return resp;
				}
			}
			else if (req.componentClass != "")
			{
				for (int i = 0; i < compCount; i++)
				{
					IEntityComponentSource comp = entSrc.GetComponent(i);
					if (comp && comp.GetClassName() == req.componentClass)
					{
						targetComp = comp;
						targetIndex = i;
						break;
					}
				}

				if (!targetComp)
				{
					resp.status = "error";
					resp.message = "No component of class '" + req.componentClass + "' on entity " + req.entityName;
					return resp;
				}
			}
			else
			{
				resp.status = "error";
				resp.message = "componentClass or componentIndex required for remove action";
				return resp;
			}

			string removedClass = targetComp.GetClassName();

			api.BeginEntityAction("Remove component via NetAPI");
			bool deleted = api.DeleteComponent(entSrc, targetComp);
			api.EndEntityAction();

			if (deleted)
			{
				resp.componentCount = entSrc.GetComponentCount();
				resp.status = "ok";
				resp.message = "Component removed: " + removedClass + " (index " + targetIndex.ToString() + ")";
			}
			else
			{
				resp.status = "error";
				resp.message = "DeleteComponent returned false for " + removedClass + " (index " + targetIndex.ToString() + ")";
			}
		}
		else if (req.action == "list")
		{
			int compCount = entSrc.GetComponentCount();
			resp.componentCount = compCount;

			for (int i = 0; i < compCount; i++)
			{
				IEntityComponentSource comp = entSrc.GetComponent(i);
				if (comp)
				{
					resp.m_aComponentClasses.Insert(comp.GetClassName());
					resp.m_aComponentIndices.Insert(i);
				}
				else
				{
					resp.m_aComponentClasses.Insert("null");
					resp.m_aComponentIndices.Insert(i);
				}
			}

			resp.status = "ok";
			resp.message = "Components listed: " + compCount.ToString();
		}
		else
		{
			resp.status = "error";
			resp.message = "Unknown action: " + req.action + ". Valid: add, remove, list";
		}

		return resp;
	}
}
