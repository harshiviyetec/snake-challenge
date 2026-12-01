note the core instructions, one small check each
to double n
  give back n * 2
end

to greet who
  say "Hi " + who
end

say double(21)
do greet "Ada"
set n to 7
say double(3) + n

count i from 10 to 1 by -3
  say i
end

set c to 0
repeat 3 times
  add 1 to c
end
say c
repeat until c is 0
  take 1 from c
end
say c
repeat while c is less than 2
  add 1 to c
end
say c
forever
  add 1 to c
  if c is 4 then leave loop
end
say c

if c is more than 5 then
  say "big"
otherwise if c is 4 then
  say "four"
otherwise
  say "small"
end
if c is at least 4 and c is at most 4 then say "exactly 4"
if c = 4 and c <> 5 then say "symbols work"

jump to skip
say "not printed"
skip:

say "Score " + 12
say 7 mod 3
say 2 ^ 3 + 1
say -2 ^ 2
say (1 + 2) * 3
SAY upper("abc") + lower("DEF")
say part("snake", 2, 3)
say first("snake", 2) + last("snake", 2)
say length of "snake"
if "a" is "A" then say "case ignored"
say unset_name
stop
say "after stop"
