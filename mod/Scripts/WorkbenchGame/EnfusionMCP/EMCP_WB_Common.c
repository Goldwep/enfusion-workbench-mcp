/**
 * EMCP_WB_Common.c - Shared helpers for the EnfusionMCP Workbench NetAPI handlers
 *
 * Static-only. Used by the EMCP_WB_* handlers to avoid duplicating entity lookup,
 * vector parsing/formatting, numeric validation and JSON escaping.
 */

class EMCP_WB_Common
{
	//------------------------------------------------------------------------------------------------
	//! Why no world is loaded in the World Editor, or "" when one is. The one check every W1 handler
	//! makes before any engine call on the World Editor API beyond the reads below. A non-null API is
	//! not enough: after a failed world load (W1.7 run of 2026-11-11, "can't load world") the API
	//! exists with no world and GetNumSubScenes crashed Workbench (access violation in
	//! EMCP_WB_World.State). Loaded means: a world path, or prefab edit mode, AND GetWorld non-null.
	//! Only GetWorldPath, IsPrefabEditMode and GetWorld are called here (safe without a world).
	static string NoWorldReason(WorldEditor worldEditor, WorldEditorAPI api)
	{
		if (!worldEditor)
			return "the World Editor is not open: GetModule returned null";
		if (!api)
			return "the World Editor has no API: no world is open";
		string worldPath = "";
		api.GetWorldPath(worldPath);
		if (worldPath == "" && !worldEditor.IsPrefabEditMode())
			return "the World Editor has no world path: no world is loaded (the last load failed or is still running)";
		if (!api.GetWorld())
			return "GetWorld returned null: the world is not loaded";
		return "";
	}

	//------------------------------------------------------------------------------------------------
	//! Linear scan of the editor entity list for an exact name match. Returns null when not found.
	static IEntitySource FindEntityByName(WorldEditorAPI api, string name)
	{
		int count = api.GetEditorEntityCount();
		for (int i = 0; i < count; i++)
		{
			IEntitySource candidate = api.GetEditorEntity(i);
			if (candidate && candidate.GetName() == name)
				return candidate;
		}
		return null;
	}

	//------------------------------------------------------------------------------------------------
	//! Strict integer check: optional leading sign, then digits only. string.ToInt() would silently
	//! return 0 for non-numeric input, so callers must use this before ToInt().
	static bool ParseInt(string s, out int value)
	{
		value = 0;
		int len = s.Length();
		if (len == 0)
			return false;

		int start = 0;
		string first = s.Get(0);
		if (first == "-" || first == "+")
			start = 1;
		if (start >= len)
			return false;

		for (int i = start; i < len; i++)
		{
			if (!s.IsDigitAt(i))
				return false;
		}

		value = s.ToInt();
		return true;
	}

	//------------------------------------------------------------------------------------------------
	//! Strict float check: only digits, sign, '.', 'e'/'E' allowed and at least one digit.
	//! string.ToFloat() would silently return 0 for non-numeric input.
	static bool ParseFloat(string s, out float value)
	{
		value = 0;
		int len = s.Length();
		if (len == 0)
			return false;

		int digits = 0;
		for (int i = 0; i < len; i++)
		{
			if (s.IsDigitAt(i))
			{
				digits++;
				continue;
			}
			string ch = s.Get(i);
			if (ch == "-" || ch == "+" || ch == "." || ch == "e" || ch == "E")
				continue;
			return false;
		}
		if (digits == 0)
			return false;

		value = s.ToFloat();
		return true;
	}

	//------------------------------------------------------------------------------------------------
	//! Parses "x y z", "x, y, z" or "x,y,z". Returns false (with a human-readable error) on any
	//! failure instead of silently yielding 0 0 0.
	static bool ParseVectorString(string str, out vector result, out string error)
	{
		result = vector.Zero;
		error = "";

		string s = str;
		s.Replace(",", " ");
		array<string> parts = {};
		s.Split(" ", parts, true);

		if (parts.Count() != 3)
		{
			error = "expected 3 numeric components ('x y z' or 'x, y, z'), got " + parts.Count().ToString() + " in '" + str + "'";
			return false;
		}

		for (int i = 0; i < 3; i++)
		{
			float f;
			if (!ParseFloat(parts[i], f))
			{
				error = "component " + i.ToString() + " ('" + parts[i] + "') is not a number in '" + str + "'";
				return false;
			}
			result[i] = f;
		}
		return true;
	}

	//------------------------------------------------------------------------------------------------
	static string VectorToString(vector v)
	{
		return v[0].ToString() + " " + v[1].ToString() + " " + v[2].ToString();
	}

	//------------------------------------------------------------------------------------------------
	//! Escapes a string for embedding inside a hand-built JSON string literal.
	static string JsonEscape(string s)
	{
		string r = s;
		r.Replace("\\", "\\\\");
		r.Replace("\"", "\\\"");
		r.Replace("\n", "\\n");
		r.Replace("\r", "\\r");
		r.Replace("\t", "\\t");
		return r;
	}
}

//------------------------------------------------------------------------------------------------
//! Branch trace of one NET API call (FINISH-PLAN.md section 10; PROOF-RULES.md 2.5, "a trace
//! record"). A guard that a pointer chain names records the side that ran with one line,
//! EMCP_WB_Trace.Mark("<Class>.<Method>#<first 8 hex of the SHA-256 of the guard's trimmed line>|then")
//! or "|else"; a loop guard marks "then" when its body runs. Each entry is recorded once per call,
//! in first-run order. Marks only record: no handler reads them, so a handler answers the same with
//! or without them.
class EMCP_WB_Trace
{
	protected static ref array<string> s_aMarks;
	protected static ref set<string> s_Seen;

	//------------------------------------------------------------------------------------------------
	//! Starts the trace of a new call (EMCP_WB_TracedRequest, built by the engine per call).
	static void Begin()
	{
		s_aMarks = {};
		s_Seen = new set<string>();
	}

	//------------------------------------------------------------------------------------------------
	//! The trace of the current call, created when no call began one.
	static array<string> Current()
	{
		if (!s_aMarks)
			Begin();
		return s_aMarks;
	}

	//------------------------------------------------------------------------------------------------
	//! Records one guard side.
	static void Mark(string entry)
	{
		if (!s_aMarks)
			Begin();
		if (s_Seen.Contains(entry))
			return;
		s_Seen.Insert(entry);
		s_aMarks.Insert(entry);
	}
}

//------------------------------------------------------------------------------------------------
//! Base of every handler request: building it starts the call's trace (EMCP_WB_Trace).
class EMCP_WB_TracedRequest : JsonApiStruct
{
	void EMCP_WB_TracedRequest()
	{
		EMCP_WB_Trace.Begin();
	}
}

//------------------------------------------------------------------------------------------------
//! Base of every handler response: answers the call's trace as `trace`, the guard sides that ran
//! (EMCP_WB_Trace.Mark entries). Additive: a client that does not read it ignores it.
class EMCP_WB_TracedResponse : JsonApiStruct
{
	ref array<string> trace;

	void EMCP_WB_TracedResponse()
	{
		trace = EMCP_WB_Trace.Current();
		RegV("trace");
	}
}
