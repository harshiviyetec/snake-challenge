note ZEENAT'S SNAKE
note A grey snake in a sky-blue world. It has a real snake head (wide cheeks, eyes and a
note flicking forked tongue) and a tail that tapers to a point and wags as it slithers.
note Arrow keys steer, space starts. Eat the apples, don't hit the walls or yourself.

note ---- settings ----------------------------------------------------------------
set speed to 120
set sky to light cyan
set snake_color to grey
set scale_color to dark grey
set food_color to red
set cell to 8

set cols to 40
set rows to 25
set best to 0
set frame to 0
set head_color to snake_color

make list cloud_x with 20, 140, 260
make list cloud_y with 34, 70, 22

do title_screen

start:
set mx to 20
set my to 12
make list xs with mx, mx - 1, mx - 2, mx - 3, mx - 4
make list ys with my, my, my, my, my
set dx to 1
set dy to 0
set score to 0
set delay to speed
set head_color to snake_color
do place_food

forever
  note one key per step; turn ignores a reverse into yourself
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

  note two pictures per step, so the tail wags and the tongue flicks smoothly
  repeat 2 times
    add 1 to frame
    do draw_scene
    wait delay / 2 ms
  end
end

gameover:
if score is more than best then set best to score
sound 220 for 300 ms
note the head blushes red where it crashed
set head_color to light red
do draw_scene
filled box at 60, 86 size 200 by 28 in white
box at 60, 86 size 200 by 28 in dark grey
write "GAME OVER - press space" at 68, 96 in black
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
  repeat while on_snake(fx, fy)
    set fx to random from 0 to cols - 1
    set fy to random from 1 to rows - 1
  end
end

to on_snake px, py
  count i from 1 to length of xs
    if item i of xs is px and item i of ys is py then give back yes
  end
  give back no
end

note ---- drawing -----------------------------------------------------------------

to draw_scene
  do draw_sky
  do draw_food
  do draw_snake
  do draw_score
end

to draw_sky
  filled box at 0, 0 size 320 by 200 in sky
  note fluffy clouds drifting slowly to the right
  count i from 1 to length of cloud_x
    set cx to ((item i of cloud_x) + floor(frame / 3)) mod 380 - 40
    set cy to item i of cloud_y
    filled box at cx, cy size 32 by 6 in white
    filled box at cx + 6, cy - 4 size 16 by 4 in white
    filled box at cx + 4, cy + 6 size 24 by 2 in white
  end
end

to draw_food
  note an apple: round-ish body, a shine, a stalk and a leaf
  set sx to fx * cell
  set sy to fy * cell
  filled box at sx + 1, sy + 2 size 6 by 5 in food_color
  filled box at sx + 2, sy + 7 size 4 by 1 in food_color
  dot at sx + 2, sy + 3 in white
  dot at sx + 4, sy + 1 in brown
  dot at sx + 5, sy in green
  dot at sx + 6, sy in green
end

to draw_snake
  set n to length of xs
  note the tip of the tail wags: 0, 1, 0, -1 pixels sideways
  set phase to frame mod 4
  set sway to 0
  if phase is 1 then set sway to 1
  if phase is 3 then set sway to -1
  note tail first, so each piece overlaps the one behind it
  count i from n to 2 by -1
    note the body is 6 pixels thick, tapering to 5, 4 and 2 at the tail
    set t to 6
    if i is n - 2 then set t to 5
    if i is n - 1 then set t to 4
    if i is n then set t to 2
    set half to floor(t / 2)
    set ax to (item i of xs) * cell + 4
    set ay to (item i of ys) * cell + 4
    set nx to (item (i - 1) of xs) * cell + 4
    set ny to (item (i - 1) of ys) * cell + 4
    set ox to 0
    set oy to 0
    if i is n then
      if ay is ny then set oy to sway otherwise set ox to sway
    end
    note a piece of body plus a bridge to the next piece, so the snake bends like a tube
    filled box at ax - half + ox, ay - half + oy size t by t in snake_color
    if ay is ny then
      filled box at min(ax, nx) - half + ox, ay - half + oy size 8 + t by t in snake_color
    otherwise
      filled box at ax - half + ox, min(ay, ny) - half + oy size t by 8 + t in snake_color
    end
    note scales on every other piece of the thick part
    if i is less than n - 2 and i mod 2 is 0 then filled box at ax - 1, ay - 1 size 2 by 2 in scale_color
  end
  do draw_head
end

to draw_head
  set hx to (item 1 of xs) * cell
  set hy to (item 1 of ys) * cell
  note shapes are given as if the snake faces right (u = forward, v = across); hbox turns them
  note neck, wide cheeks, then a narrowing snout
  do hbox 0, 1, 5, 6, head_color
  do hbox 2, 0, 4, 8, head_color
  do hbox 6, 1, 1, 6, head_color
  do hbox 7, 2, 1, 4, head_color
  note eyes: white with a black pupil looking ahead
  do hbox 3, 1, 2, 2, white
  do hbox 3, 5, 2, 2, white
  do hbox 4, 2, 1, 1, black
  do hbox 4, 5, 1, 1, black
  note nostrils
  do hbox 6, 2, 1, 1, scale_color
  do hbox 6, 5, 1, 1, scale_color
  note the forked tongue flicks out every other picture
  if frame mod 4 is less than 2 then
    do hbox 8, 3, 2, 2, red
    do hbox 10, 2, 1, 1, red
    do hbox 10, 5, 1, 1, red
  end
end

to hbox u, v, w, h, c
  note one box of the head, turned to face the way the snake is going
  if dx is 1 then filled box at hx + u, hy + v size w by h in c
  if dx is -1 then filled box at hx + 8 - u - w, hy + v size w by h in c
  if dy is 1 then filled box at hx + v, hy + u size h by w in c
  if dy is -1 then filled box at hx + v, hy + 8 - u - w size h by w in c
end

to draw_score
  note white shadow first, so the score stays readable over clouds and snake
  set label to "SCORE " + score + "  BEST " + best
  write label at 5, 5 in white
  write label at 4, 4 in black
end

to title_screen
  note a snake slithering towards an apple while we wait for space
  make list xs with 22, 21, 20, 19, 18, 17, 16, 15, 14, 13
  make list ys with 9, 9, 9, 9, 9, 9, 9, 9, 9, 9
  set dx to 1
  set dy to 0
  set fx to 25
  set fy to 9
  repeat until key is "space"
    add 1 to frame
    do draw_sky
    do draw_food
    do draw_snake
    write "ZEENAT'S SNAKE" at 105, 105 in white
    write "ZEENAT'S SNAKE" at 104, 104 in black
    write "press space to start" at 80, 124 in black
    write "arrow keys to steer" at 84, 140 in dark grey
    wait 60 ms
  end
end
