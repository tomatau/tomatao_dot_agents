--[[
What slots-start.lua and slots-wait.lua share. A slot is a pane labelled
with its name, beside the calling pane, that runs one command at a time.
]]

local slots = {}

-- Each slot's name and pane id.
function slots.placed()
  local listed = assert(rex.session.list_blocks({}))
  local found = {}
  for _, block in ipairs(listed.blocks) do
    if block.placement == "placed" and block.label
      and block.block_id ~= rex.block_id then
      found[block.label] = block.block_id
    end
  end
  return found
end

-- Each start makes a fresh pane, so a pane that has not exited is still
-- running.
function slots.finished(block)
  return assert(rex.call("block.method", {
    session_id = rex.session_id, block_id = block, method = "process",
  })).last_exit
end

return slots
