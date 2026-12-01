note a dot that moves with A and D, one frame per loop
set x to 160
forever
  set k to key
  if k is "a" then take 4 from x
  if k is "d" then add 4 to x
  clear screen
  dot at x, 100
  wait 16 ms
end
