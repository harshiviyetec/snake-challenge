note settings the judge can change
set speed to 100
set snake_color to light green
set food_color to light red
set cell to 8

note SNAKE - Person C
note Arrow keys steer. Eat the food, don't hit the walls or yourself.
note The board is 40 x 25 cells of 8 x 8 pixels (CONTRACT.md section 2).

set best to 0

clear screen
write "SNAKE" at 140, 80 in snake_color
write "press space to start" at 80, 104 in white
wait until key is "space"

start:
make list xs with 20, 19, 18
make list ys with 12, 12, 12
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
  if x is less than 0 or x is more than 39 then jump to gameover
  if y is less than 0 or y is more than 24 then jump to gameover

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
  filled box at fx * cell, fy * cell size cell by cell in food_color
  count i from 1 to length of xs
    filled box at (item i of xs) * cell, (item i of ys) * cell size cell by cell in snake_color
  end
  write "SCORE " + score + "  BEST " + best at 4, 4 in white
  wait delay ms
end

gameover:
if score is more than best then set best to score
sound 220 for 300 ms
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
  set fx to random from 0 to 39
  set fy to random from 0 to 24
  repeat while on_snake(fx, fy)
    set fx to random from 0 to 39
    set fy to random from 0 to 24
  end
end

to on_snake px, py
  count i from 1 to length of xs
    if item i of xs is px and item i of ys is py then give back yes
  end
  give back no
end
