note DIWALI NIGHT - a festival of lights with animated fireworks
note Rockets rise from the ground, burst into colourful sparks that fall with gravity,
note while diyas (oil lamps) flicker along the house. Press Stop to end.

note ---- settings ------------------------------------------------------------
set sparks_per_burst to 48
set pool to 240
set gravity to 0.05

note ---- spark pool: one slot per spark, life 0 means the slot is free -------
make list sx
make list sy
make list svx
make list svy
make list slife
make list scol
repeat pool times
  add 0 to end of sx
  add 0 to end of sy
  add 0 to end of svx
  add 0 to end of svy
  add 0 to end of slife
  add 0 to end of scol
end

note ---- up to 3 rockets in the air at once ----------------------------------
make list rx with 0, 0, 0
make list ry with 0, 0, 0
make list rvy with 0, 0, 0
make list rcol with 0, 0, 0
make list ron with no, no, no

make list colors with yellow, light red, light green, light cyan, pink, white, light blue

note ---- stars: fixed places, they twinkle -----------------------------------
make list stx
make list sty
repeat 40 times
  add random from 0 to 319 to end of stx
  add random from 0 to 120 to end of sty
end

set frame to 0

forever
  add 1 to frame
  clear screen
  do draw_sky
  do launch_rockets
  do move_rockets
  do move_sparks
  do draw_town
  wait 30 ms
end

note ---- drawing ---------------------------------------------------------------

to draw_sky
  note twinkling stars
  count i from 1 to length of stx
    if random from 0 to 9 is more than 1 then dot at item i of stx, item i of sty in light grey
  end
  note the moon: a filled disc made of circles, with a dark bite for a crescent
  count r from 1 to 10
    circle at 290, 24 size r in yellow
  end
  count r from 1 to 9
    circle at 295, 21 size r in black
  end
  write "HAPPY DIWALI" at 112, 6 in yellow
end

to draw_town
  note ground
  filled box at 0, 176 size 320 by 24 in brown
  note house with a roof, door and glowing windows
  filled box at 110, 132 size 100 by 44 in dark grey
  count k from 0 to 14
    line from 104 + k * 2, 132 - k to 216 - k * 2, 132 - k in red
  end
  filled box at 150, 152 size 20 by 24 in black
  filled box at 122, 142 size 16 by 12 in yellow
  filled box at 182, 142 size 16 by 12 in yellow
  note a string of lights under the roof, chasing along
  count k from 0 to 12
    set c to item ((k + frame) mod length of colors) + 1 of colors
    dot at 112 + k * 8, 134 in c
  end
  note diyas: clay lamps with flickering flames
  count k from 0 to 7
    set x to 20 + k * 40
    filled box at x - 4, 182 size 9 by 3 in brown
    filled box at x - 3, 185 size 7 by 2 in red
    set h to random from 2 to 4
    filled box at x, 182 - h size 1 by h in yellow
    dot at x, 181 - h in light red
  end
end

note ---- rockets ---------------------------------------------------------------

to launch_rockets
  count i from 1 to 3
    if not (item i of ron) and random from 0 to 99 is less than 7 then
      set item i of ron to yes
      set item i of rx to random from 30 to 290
      set item i of ry to 175
      set item i of rvy to -2.6 - random
      set item i of rcol to item (random from 1 to length of colors) of colors
    end
  end
end

to move_rockets
  count i from 1 to 3
    if item i of ron then
      set y to item i of ry
      set x to item i of rx
      line from x, y to x, y + 6 in brown
      dot at x, y in white
      set item i of ry to y + item i of rvy
      set item i of rvy to item i of rvy + gravity
      if item i of rvy is more than -0.6 then
        set item i of ron to no
        do burst x, y, item i of rcol
      end
    end
  end
end

to burst x, y, c
  sound 120 + random from 0 to 80 for 60 ms
  set made to 0
  set speed to 1.4 + random * 1.2
  count i from 1 to pool
    if item i of slife is 0 then
      set angle to made * 6.2832 / sparks_per_burst
      set item i of sx to x
      set item i of sy to y
      note every other spark is slower, giving an inner and an outer ring
      set s to speed
      if made mod 2 is 1 then set s to speed * 0.55
      set item i of svx to cos(angle) * s
      set item i of svy to sin(angle) * s
      set item i of slife to random from 28 to 42
      set item i of scol to c
      add 1 to made
      if made is sparks_per_burst then leave loop
    end
  end
end

note ---- sparks ----------------------------------------------------------------

to move_sparks
  count i from 1 to pool
    set life to item i of slife
    if life is more than 0 then
      set x to item i of sx
      set y to item i of sy
      note old sparks cool down to orange, then to dark red
      set c to item i of scol
      if life is less than 14 then set c to light red
      if life is less than 7 then set c to red
      filled box at x, y size 2 by 2 in c
      if life is more than 20 then dot at x - item i of svx * 2, y - item i of svy * 2 in c
      set item i of sx to x + item i of svx
      set item i of sy to y + item i of svy
      set item i of svx to item i of svx * 0.97
      set item i of svy to item i of svy * 0.97 + gravity
      set item i of slife to life - 1
    end
  end
end
