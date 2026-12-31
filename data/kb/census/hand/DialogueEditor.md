# Dialogue Editor

## What it is

- The Dialogue Editor is a Workbench module for dialogue graph editing: import FDX, export GraphML, validate the current dialogue, start, stop and step a preview, group and ungroup nodes, and node presets. [row: ui:none/module/Module: Dialogue Editor]
- That feature list comes from one source in build 1.8.0.13 only. [row: ui:none/module/Module: Dialogue Editor]
- A `.dlg` file is a dialogue config edited by the Dialogue Editor. [row: file:.dlg]
- A `.dlg` file is documented as a configuration file for one dialogue scene, with the resource class DialogueResource, and the ledger records zero `.dlg` files in the game paks or the Workbench paks. [row: file:file-type/.dlg Dialogue config]

## Script API

- The Workbench script API declares a DialogueEditor class, seen in builds 1.8.0.13 and 1.9.0.37. [row: api:DialogueEditor]
- It has four methods: GetCurrentDialogue, GetCurrentNode, BeginEditAction and EndEditAction. [row: api:DialogueEditor.GetCurrentDialogue/0] [row: api:DialogueEditor.GetCurrentNode/0] [row: api:DialogueEditor.BeginEditAction/1] [row: api:DialogueEditor.EndEditAction/1]
- The 1.8.0.13 recon import also names the same four methods on a Script Editor row called DialogueEditor module; no Script Editor listing or live walk has confirmed it. [row: ui:ScriptEditor/module/DialogueEditor module]
- Current dialogue returns the container of the dialogue scene in the active tab; that it is null when no tab is open is [unverified]. [row: api:method/Current dialogue]
- Current node returns the container of the selected graph node; its behaviour with several nodes selected is [unverified]. [row: api:method/Current node]
- Begin edit action opens a named undo step before containers change. [row: api:method/Begin edit action]
- End edit action closes the undo step and can refresh the whole graph. [row: api:method/End edit action]
- Open a dialogue loads a `.dlg` into a tab; its row has no alias because seven recon rows name the same engine method. [row: api:method/Open a dialogue]
- Container by index returns module containers, probably one per open tab; that is [unverified]. [row: api:method/Container by index]

## Docks and options

- The executable holds names for six docks: withheld (D4): 13 chars, sha256 0b2b678436e5d095, withheld (D4): 15 chars, sha256 d2096d3c5a6bda01, withheld (D4): 11 chars, sha256 ce0f4668354308bf, withheld (D4): 20 chars, sha256 b556a0c01e5d8afe, withheld (D4): 18 chars, sha256 5f22f8a8fa593bda and withheld (D4): 19 chars, sha256 417bb1e4ea2b3116. [row: withheld (D4): 37 chars, sha256 d67035903ca60b7f] [row: withheld (D4): 39 chars, sha256 0f4b845f1c135fa8] [row: withheld (D4): 35 chars, sha256 bccbbf06f27eee92] [row: withheld (D4): 44 chars, sha256 f56d038db0a69452] [row: withheld (D4): 42 chars, sha256 54531a64c851771b] [row: withheld (D4): 43 chars, sha256 bffac4076c72b36c]
- These dock rows come from strings in the executable, not from a live walk, and sit at tier T0. [row: withheld (D4): 35 chars, sha256 bccbbf06f27eee92]
- A main toolbar named withheld (D4): 11 chars, sha256 ceb749303cccf8df is recorded the same way. [row: withheld (D4): 38 chars, sha256 b899eb609c75d5be]
- The editor options are RestoreTabs, RestoreView, AutoConnectNewNode, NewNodeAnchorPoint, AutoAddDefaultSpeaker, DefaultSpeakerName, ShowPreviewPanelAutomatically, ShowControlsPanelAutomatically, ShowOnlyConnectable, AutoAssignSpeakersOption and AutoSelectTextBox. [row: ui:LocalizationEditor/option/Editor options (DialogueEditorOptions)]
- A Game diag menu named Dialogue has a Demo entry that enables or disables dialogue demo mode. [row: diag:Game/Dialogue/Demo]

## Reachability

- The candidate paths for the module row are net-api-handler and builtin-net-handler, both policy defaults recorded as candidates. [row: withheld (D4): 39 chars, sha256 8f4c4bd2e91c2313]
- The decision log records that opening the module by script returned false in the sandbox run, so the module was not reachable in that build. [unverified]
- The decision log (OD-8) rules the Dialogue Editor's 36 rows blocked on probe P-U23, re-checked each build; that ruling is not applied in the ledger. [unverified]
- The ledger carries a P-U23 blocked disposition on the two `.dlg` file-type rows only. [row: file:.dlg] [row: file:file-type/.dlg Dialogue config]

[Module page: DialogueEditor](../modules/DialogueEditor.md)
