--[[
Wait for the command in a slot to exit.

  rex do slots-wait.lua --args '{"slot":"tests","timeout":600}'

Returns the command's exit code and its pane id. With a timeout, fails if the
command outlives that many seconds, leaving it running in the slot.
]]

local slots = require("slots")
local args = rex.args

if type(args.slot) ~= "string" then error("pass the slot's name as slot", 0) end
local block = slots.placed()[args.slot]
if not block then error("no slot named " .. args.slot, 0) end

-- The exit event can fire before the wait starts, so check the pane between
-- short waits as well.
local deadline = args.timeout and os.time() + args.timeout
while true do
  local exit = slots.finished(block)
  if exit then return { exit_code = exit.exit_code, block_id = block } end
  if deadline and os.time() >= deadline then
    error("slot " .. args.slot .. " still running after "
      .. args.timeout .. "s", 0)
  end
  rex.wait("terminal.child_exited", { block_id = block }, 5)
end
