note settings the judge can change
set speed to 120
set snake_color to light green
set food_color to light red
set cell to 8

note SNAKE - Person C
note Arrow keys steer. Eat the food, don't hit the walls or yourself.
note The board fills the 320 x 200 screen: 40 x 25 cells when cell is 8.

set cols to floor(320 / cell)
set rows to floor(200 / cell)
set eye to max(1, floor(cell / 4))
set best to 0

do title_screen

start:
set mx to floor(cols / 2)
set my to floor(rows / 2)
make list xs with mx, mx - 1, mx - 2
make list ys with my, my, my
set dx to 1
set dy to 0
set score to 0
set delay to speed
do place_food

forever
  note one key per frame; turn ignores a reverse into yourself
  set k to key
  if k is "up" then do turn 0, -1
  if k is "down" then do turn 0, 1
  if k is "left" then do turn -1, 0
  if k is "right" then do turn 1, 0

  note where the head goes next
  set x to (item 1 of xs) + dx
  set y to (item 1 of ys) + dy
  if x is less than 0 or x is at least cols then jump to gameover
  if y is less than 0 or y is at least rows then jump to gameover

  note the tail moves away this step unless we eat, so don't count it as a crash
  set grow to x is fx and y is fy
  set body to length of xs
  if not grow then take 1 from body
  count i from 1 to body
    if item i of xs is x and item i of ys is y then jump to gameover
  end

  note move: new head at the front, drop the tail unless we ate
  put x at start of xs
  put y at start of ys
  if grow then
    add 1 to score
    beep
    if delay is more than 40 then take 4 from delay
    do place_food
  otherwise
    remove last from xs
    remove last from ys
  end

  note draw the frame
  clear screen
  do draw_grid
  do draw_food
  do draw_snake
  do draw_score
  wait delay ms
end

gameover:
if score is more than best then set best to score
sound 220 for 300 ms
note the head turns red where it crashed
filled box at (item 1 of xs) * cell, (item 1 of ys) * cell size cell by cell in red
do draw_score
filled box at 60, 86 size 200 by 28 in black
box at 60, 86 size 200 by 28 in yellow
write "GAME OVER - press space" at 68, 96 in yellow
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
  set fy to random from 0 to rows - 1
  repeat while on_snake(fx, fy)
    set fx to random from 0 to cols - 1
    set fy to random from 0 to rows - 1
  end
end

to on_snake px, py
  count i from 1 to length of xs
    if item i of xs is px and item i of ys is py then give back yes
  end
  give back no
end

note ---- drawing ----

to draw_grid
  note a faint dot at the corner of every cell
  count gy from 0 to rows - 1
    count gx from 0 to cols - 1
      dot at gx * cell, gy * cell in dark grey
    end
  end
end

to draw_food
  note an apple: round-ish body, a shine and a green stalk
  set sx to fx * cell
  set sy to fy * cell
  filled box at sx + 1, sy + 1 size cell - 2 by cell - 2 in food_color
  dot at sx + 2, sy + 2 in white
  dot at sx + floor(cell / 2), sy in green
end

to draw_snake
  set n to length of xs
  note tail first, so the head ends up on top
  count i from n to 2 by -1
    set sx to (item i of xs) * cell
    set sy to (item i of ys) * cell
    if i is n then
      note the tail is a little thinner
      filled box at sx + 1, sy + 1 size cell - 2 by cell - 2 in snake_color
    otherwise
      filled box at sx, sy size cell by cell in snake_color
      note every other segment gets a dark ring, like scales
      if i mod 2 is 0 then box at sx + 1, sy + 1 size cell - 2 by cell - 2 in dark grey
    end
  end
  filled box at (item 1 of xs) * cell, (item 1 of ys) * cell size cell by cell in snake_color
  do draw_eyes
end

to draw_eyes
  set sx to (item 1 of xs) * cell
  set sy to (item 1 of ys) * cell
  set lo to 1
  set hi to cell - eye - 1
  note the eyes sit on the side the snake is heading
  if dx is 1 then
    set e1x to hi
    set e1y to lo
    set e2x to hi
    set e2y to hi
  otherwise if dx is -1 then
    set e1x to lo
    set e1y to lo
    set e2x to lo
    set e2y to hi
  otherwise if dy is -1 then
    set e1x to lo
    set e1y to lo
    set e2x to hi
    set e2y to lo
  otherwise
    set e1x to lo
    set e1y to hi
    set e2x to hi
    set e2y to hi
  end
  note pupils look forward
  set pox to 0
  set poy to 0
  if dx is 1 then set pox to eye - 1
  if dy is 1 then set poy to eye - 1
  filled box at sx + e1x, sy + e1y size eye by eye in white
  filled box at sx + e2x, sy + e2y size eye by eye in white
  dot at sx + e1x + pox, sy + e1y + poy in black
  dot at sx + e2x + pox, sy + e2y + poy in black
end

to draw_score
  note black shadow first, so the score stays readable over the snake
  set label to "SCORE " + score + "  BEST " + best
  write label at 5, 5 in black
  write label at 4, 4 in white
end

to title_screen
  clear screen
  do draw_grid
  note a little snake chasing an apple above the title
  count i from 0 to 9
    filled box at 112 + i * 8, 56 size 8 by 8 in snake_color
    if i mod 2 is 1 then box at 113 + i * 8, 57 size 6 by 6 in dark grey
  end
  filled box at 189, 57 size 2 by 2 in white
  filled box at 189, 61 size 2 by 2 in white
  dot at 190, 57 in black
  dot at 190, 61 in black
  filled box at 201, 57 size 6 by 6 in food_color
  dot at 202, 58 in white
  dot at 204, 56 in green
  note bold title: the same text twice, one pixel apart
  write "SNAKE" at 140, 80 in green
  write "SNAKE" at 141, 80 in snake_color
  write "press space to start" at 80, 104 in white
  write "arrow keys to steer" at 84, 120 in light grey
  wait until key is "space"
end
