note settings you can change
set speed to 180
set snake_color to pink
set hair_color to light blue
set cell to 10

note JYOTI'S SNAKE - a pink snake with flowing blue hair
note Arrow keys steer. Eat the burgers, don't hit the walls or yourself.

set cols to floor(320 / cell)
set rows to floor(200 / cell)
set half to floor(cell / 2)
set q to floor(cell / 4)
set best to 0

do title_screen

start:
set mx to floor(cols / 2)
set my to floor(rows / 2)
make list xs with mx, mx - 1, mx - 2, mx - 3, mx - 4
make list ys with my, my, my, my, my
set dx to 1
set dy to 0
set score to 0
set delay to speed
set tick to 0
do place_food

forever
  set k to key
  if k is "up" then do turn 0, -1
  if k is "down" then do turn 0, 1
  if k is "left" then do turn -1, 0
  if k is "right" then do turn 1, 0

  set x to (item 1 of xs) + dx
  set y to (item 1 of ys) + dy
  if x is less than 0 or x is at least cols then jump to gameover
  if y is less than 0 or y is at least rows then jump to gameover

  note the tail moves away this step unless we eat, so it is not a crash
  set grow to x is fx and y is fy
  set body to length of xs
  if not grow then take 1 from body
  count i from 1 to body
    if item i of xs is x and item i of ys is y then jump to gameover
  end

  put x at start of xs
  put y at start of ys
  if grow then
    add 1 to score
    play E5 for 90 ms
    if delay is more than 90 then take 3 from delay
    do place_food
  otherwise
    remove last from xs
    remove last from ys
  end

  add 1 to tick
  do draw_forest
  do draw_burger fx * cell, fy * cell
  do draw_body
  do draw_head
  do draw_birds
  do draw_score
  wait delay ms
end

gameover:
if score is more than best then set best to score
sound 220 for 300 ms
note the head blushes red where it crashed
set hx to (item 1 of xs) * cell
set hy to (item 1 of ys) * cell
do rounded hx, hy, cell, red
do draw_score
filled box at 56, 84 size 208 by 32 in black
box at 56, 84 size 208 by 32 in snake_color
box at 57, 85 size 206 by 30 in magenta
write "GAME OVER - press space" at 68, 96 in snake_color
wait until key is "space"
jump to start

to turn a, b
  note no 180-degree turns: that would crash straight into the neck
  if a is not -dx or b is not -dy then
    set dx to a
    set dy to b
  end
end

to place_food
  set fx to random from 0 to cols - 1
  set fy to random from 1 to rows - 1
  repeat while on_snake(fx, fy) or on_tree(fx, fy)
    set fx to random from 0 to cols - 1
    set fy to random from 1 to rows - 1
  end
end

to on_tree px, py
  note the forest is still on screen from the last frame: leaves or trunk mean a tree
  set c1 to color at px * cell + half, py * cell + half
  set c2 to color at px * cell + 2, py * cell + 2
  give back c1 is light green or c1 is brown or c2 is light green or c2 is brown
end

to on_snake px, py
  count i from 1 to length of xs
    if item i of xs is px and item i of ys is py then give back yes
  end
  give back no
end

note ---- drawing ----

to rounded x0, y0, w, c
  note a square with its corners cut off, so segments look like soft beads
  filled box at x0 + 1, y0 size w - 2 by w in c
  filled box at x0, y0 + 1 size w by w - 2 in c
end

to draw_forest
  note green forest floor with grass tufts and tiny flowers, the same every frame
  filled box at 0, 0 size 320 by 200 in green
  count gy from 0 to rows - 1
    count gx from 0 to cols - 1
      set seed to (gx * 7 + gy * 13) mod 9
      set gx0 to gx * cell + 3
      set gy0 to gy * cell + 6
      if seed is 0 then
        dot at gx0, gy0 in light green
        dot at gx0 + 1, gy0 - 1 in light green
        dot at gx0 + 2, gy0 in light green
      otherwise if seed is 4 then
        dot at gx0 + 1, gy0 - 1 in yellow
      end
    end
  end
  note trees around the edges, so the middle stays open for playing
  do tree -6, 56
  do tree 288, 4
  do tree 300, 92
  do tree 16, 166
  do tree 136, 174
  do tree 252, 168
end

to tree x0, y0
  note a round leafy tree with a brown trunk and a few red apples
  filled box at x0 + 9, y0 + 16 size 6 by 11 in brown
  line from x0 + 14, y0 + 17 to x0 + 14, y0 + 26 in black
  filled box at x0 + 6, y0 size 12 by 2 in light green
  filled box at x0 + 2, y0 + 2 size 20 by 4 in light green
  filled box at x0, y0 + 6 size 24 by 8 in light green
  filled box at x0 + 2, y0 + 14 size 20 by 3 in light green
  filled box at x0 + 6, y0 + 17 size 12 by 2 in light green
  note darker leaves give the crown some depth
  dot at x0 + 4, y0 + 8 in green
  dot at x0 + 9, y0 + 4 in green
  dot at x0 + 15, y0 + 9 in green
  dot at x0 + 19, y0 + 6 in green
  dot at x0 + 11, y0 + 12 in green
  dot at x0 + 7, y0 + 15 in green
  dot at x0 + 17, y0 + 14 in green
  dot at x0 + 21, y0 + 11 in green
  filled box at x0 + 6, y0 + 9 size 2 by 2 in red
  filled box at x0 + 16, y0 + 3 size 2 by 2 in red
  filled box at x0 + 13, y0 + 15 size 2 by 2 in red
end

to draw_birds
  note three birds flying across the forest at different heights and speeds, flapping
  count b from 1 to 3
    set bx to (tick * (b + 1) + b * 110) mod 360 - 20
    set bh to b * 45
    if (tick + b) mod 2 is 0 then
      line from bx - 5, bh - 3 to bx, bh in black
      line from bx, bh to bx + 5, bh - 3 in black
      line from bx - 4, bh - 3 to bx, bh + 1 in black
      line from bx, bh + 1 to bx + 4, bh - 3 in black
    otherwise
      line from bx - 5, bh + 2 to bx, bh in black
      line from bx, bh to bx + 5, bh + 2 in black
      line from bx - 4, bh + 3 to bx, bh + 1 in black
      line from bx, bh + 1 to bx + 4, bh + 3 in black
    end
  end
end

to draw_body
  set n to length of xs
  note tail first, so each segment sits on top of the one behind it
  count i from n to 2 by -1
    set qx to (item i of xs) * cell
    set qy to (item i of ys) * cell
    note the last two segments get smaller: a pointed tail
    set inset to 0
    if i is n then set inset to 2
    if i is n - 1 then set inset to 1
    do rounded qx + inset, qy + inset, cell - inset * 2, snake_color
    note magenta polka dots on every other segment, and a white shine on each
    if inset is 0 and i mod 2 is 0 then filled box at qx + half - 1, qy + half - 1 size 2 by 2 in magenta
    dot at qx + inset + 2, qy + inset + 2 in white
  end
end

to draw_head
  set hx to (item 1 of xs) * cell
  set hy to (item 1 of ys) * cell
  set cx to hx + half
  set cy to hy + half
  note side direction: a quarter turn from where the snake is heading
  set sdx to -dy
  set sdy to dx
  do rounded hx, hy, cell, snake_color

  note blue hair: five thick locks fanning out behind the head, swaying every frame
  set w to (tick mod 2) * 2 - 1
  count k from -2 to 2
    set x1 to cx - dx * 2 + sdx * k
    set y1 to cy - dy * 2 + sdy * k
    set x2 to cx - dx * (cell + 5) + sdx * (k * 5 + w)
    set y2 to cy - dy * (cell + 5) + sdy * (k * 5 + w)
    line from x1, y1 to x2, y2 in blue
    line from x1 + sdx, y1 + sdy to x2 + sdx, y2 + sdy in hair_color
    line from x1 - dx, y1 - dy to x2 - dx, y2 - dy in blue
    dot at x2 - dx, y2 - dy in light cyan
  end
  note a thick fringe across the back of the head
  filled box at cx - dx * 3 - abs(sdx) * 4, cy - dy * 3 - abs(sdy) * 4 size 1 + abs(sdx) * 8 + abs(dx) by 1 + abs(sdy) * 8 + abs(dy) in blue
  line from cx - dx * 2 - sdx * 3, cy - dy * 2 - sdy * 3 to cx - dx * 2 + sdx * 3, cy - dy * 2 + sdy * 3 in hair_color

  note two big eyes looking forward
  count side from -1 to 1 by 2
    set ex to cx + dx * q + sdx * q * side
    set ey to cy + dy * q + sdy * q * side
    filled box at ex - 1, ey - 1 size 3 by 3 in white
    dot at ex + dx, ey + dy in black
  end

  note a little forked tongue that flicks in and out
  if tick mod 4 is less than 2 then
    set tx to cx + dx * half
    set ty to cy + dy * half
    line from tx, ty to tx + dx * 3, ty + dy * 3 in red
    dot at tx + dx * 4 + sdx, ty + dy * 4 + sdy in red
    dot at tx + dx * 4 - sdx, ty + dy * 4 - sdy in red
  end
end

to draw_burger x0, y0
  note a burger, top to bottom: sesame bun, lettuce, cheese, patty, bottom bun
  note (drawn for 10 x 10 cells)
  filled box at x0 + 2, y0 size 6 by 1 in brown
  filled box at x0 + 1, y0 + 1 size 8 by 2 in brown
  dot at x0 + 3, y0 + 1 in white
  dot at x0 + 6, y0 + 1 in white
  dot at x0 + 4, y0 + 2 in white
  filled box at x0, y0 + 3 size 10 by 1 in light green
  dot at x0, y0 + 4 in light green
  dot at x0 + 9, y0 + 4 in light green
  filled box at x0 + 1, y0 + 4 size 8 by 1 in yellow
  dot at x0 + 7, y0 + 5 in yellow
  filled box at x0 + 1, y0 + 5 size 6 by 2 in red
  dot at x0 + 8, y0 + 5 in red
  dot at x0 + 8, y0 + 6 in red
  filled box at x0 + 1, y0 + 7 size 8 by 1 in brown
  filled box at x0 + 2, y0 + 8 size 6 by 1 in brown
end

to heart x0, y0, c
  filled box at x0 + 1, y0 size 2 by 1 in c
  filled box at x0 + 4, y0 size 2 by 1 in c
  filled box at x0, y0 + 1 size 7 by 2 in c
  filled box at x0 + 1, y0 + 3 size 5 by 1 in c
  filled box at x0 + 2, y0 + 4 size 3 by 1 in c
  dot at x0 + 3, y0 + 5 in c
end

to draw_score
  set label to "SCORE " + score + "  BEST " + best
  do heart 4, 5, snake_color
  write label at 15, 5 in black
  write label at 14, 4 in white
end

to title_screen
  set tick to 0
  do draw_forest
  note the snake itself poses above the title, about to eat a burger
  make list xs with 18, 17, 16, 15, 14, 13, 12, 11
  make list ys with 6, 6, 6, 6, 6, 6, 6, 6
  set dx to 1
  set dy to 0
  do draw_body
  do draw_head
  do draw_burger 20 * cell, 6 * cell
  do draw_birds
  note a dark panel behind the words keeps them easy to read on the grass
  filled box at 74, 92 size 172 by 58 in black
  box at 74, 92 size 172 by 58 in snake_color
  note bold title: the same text twice, one pixel apart, with a heart each side
  write "JYOTI'S SNAKE" at 108, 100 in magenta
  write "JYOTI'S SNAKE" at 109, 100 in snake_color
  do heart 94, 101, snake_color
  do heart 219, 101, snake_color
  write "press space to start" at 80, 124 in white
  write "arrow keys to steer" at 84, 140 in light grey
  wait until key is "space"
end
