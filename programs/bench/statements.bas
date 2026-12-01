note statements per second: 1 million loop passes, 2 statements each
set t to time
set s to 0
count i from 1 to 1000000
  add i to s
end
set e to time - t
say "1M ADDS: " + e + " S"
say (2000000 / e) + " STMT/S"
