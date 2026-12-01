note pixels per second: 10 full screens of dots
set t to time
count f from 1 to 10
  count y from 0 to 199
    count x from 0 to 319
      dot at x, y in (x + y + f) mod 16
    end
  end
end
set e to time - t
say "10 FRAMES: " + e + " S"
say (640000 / e) + " PX/S"
