note ================================================================
note  HARSHIV'S SNAKE - neon drift
note  A smooth Snake: the snake glides between cells every frame,
note  the food pulses, eating bursts into sparks, golden stars give
note  bonus points, levels speed things up, and every event has its
note  own sound. Arrow keys steer, P pauses.
note ================================================================

note ---- settings the judge can change ----------------------------
set speed to 8
set food_color to light red
set cell to 10

note ---- the board ----------------------------------------------
set top to 20
set cols to floor(320 / cell)
set rows to floor((200 - top) / cell)
set best to 0
set t to time
set prev_t to t

make list rainbow with light red, yellow, light green, light cyan, light blue, pink
make list aurora_colors with blue, green, magenta

do setup
do title_screen

new_game:
set mid to floor(rows / 2)
make list xs with 8, 7, 6, 5
make list ys with mid, mid, mid, mid
make list pxs with 8, 7, 6, 5
make list pys with mid, mid, mid, mid
make list qdx
make list qdy
set ddx to 1
set ddy to 0
set score to 0
set level to 1
set eaten to 0
set steps_per_s to speed
set t to time
set last_step to t
set gold to no
set dead to no
set paused to no
set new_best to no
set ox to 0
set oy to 0
set banner_until to 0
set flash_until to 0
set score_flash to 0
do place_food
do start_sound

forever
  set prev_t to t
  set t to time
  do read_keys

  if paused then
    note frozen: keep the glide where it was, and don't let the golden star's timer run
    set last_step to t - pause_frac
    add t - prev_t to gold_until
  otherwise
    set step_len to 1 / steps_per_s
    if t - last_step is at least step_len then
      add step_len to last_step
      if t - last_step is more than step_len then set last_step to t

      note take the next queued turn, if any
      if length of qdx is more than 0 then
        set ddx to item 1 of qdx
        set ddy to item 1 of qdy
        remove first from qdx
        remove first from qdy
      end

      set nx to (item 1 of xs) + ddx
      set ny to (item 1 of ys) + ddy
      set grow to (nx is fx and ny is fy) or (gold and nx is gx and ny is gy)
      if hits(nx, ny, grow) then jump to crash

      do remember
      put nx at start of xs
      put ny at start of ys

      if nx is fx and ny is fy then
        do eat_food
      otherwise if gold and nx is gx and ny is gy then
        do eat_gold
      otherwise
        remove last from xs
        remove last from ys
      end
    end

    if gold and t is more than gold_until then
      set gold to no
      do schedule 0, 300, 60
      do schedule 0.06, 200, 90
    end
  end

  do draw_frame
  do run_sounds
  wait
end

crash:
set dead to yes
do crash_sound
note the snake bursts into sparks, segment by segment, in its own colours
count ci from 1 to length of xs
  set cc to item ((ci + floor(t * 8)) mod 6) + 1 of rainbow
  set bx1 to (item ci of xs) * cell + cell / 2
  set by1 to top + (item ci of ys) * cell + cell / 2
  do burst bx1, by1, 4, cc
end
set bx1 to (item 1 of xs) * cell + cell / 2
set by1 to top + (item 1 of ys) * cell + cell / 2
do burst bx1, by1, 30, white
if score is more than best then
  set best to score
  set new_best to yes
end

note shake the screen, settling down over a second
set crash_t to time
repeat until time - crash_t is more than 1
  set prev_t to t
  set t to time
  set shake to (1 - (t - crash_t)) * 4
  set ox to (random * 2 - 1) * shake
  set oy to (random * 2 - 1) * shake
  do draw_frame
  do run_sounds
  wait
end
set ox to 0
set oy to 0

note game over: everything keeps moving until space is pressed
forever
  set prev_t to t
  set t to time
  set k to key
  if k is "space" then leave loop
  do draw_frame
  do draw_gameover
  do run_sounds
  wait
end
jump to new_game

note =================================================================
note  game rules
note =================================================================

to hits hx, hy, growing
  if hx is less than 0 or hx is at least cols then give back yes
  if hy is less than 0 or hy is at least rows then give back yes
  note the tail moves away this step unless we grow, so it doesn't count
  set body to length of xs
  if not growing then take 1 from body
  count hi from 1 to body
    if item hi of xs is hx and item hi of ys is hy then give back yes
  end
  give back no
end

to remember
  note where every segment was before this step, so drawing can glide from there
  make list pxs
  make list pys
  count mi from 1 to length of xs
    add item mi of xs to end of pxs
    add item mi of ys to end of pys
  end
end

to on_snake sx0, sy0
  count oi from 1 to length of xs
    if item oi of xs is sx0 and item oi of ys is sy0 then give back yes
  end
  give back no
end

to place_food
  set fx to random from 0 to cols - 1
  set fy to random from 0 to rows - 1
  repeat while on_snake(fx, fy) or (gold and fx is gx and fy is gy)
    set fx to random from 0 to cols - 1
    set fy to random from 0 to rows - 1
  end
end

to place_gold
  set gx to random from 0 to cols - 1
  set gy to random from 0 to rows - 1
  repeat while on_snake(gx, gy) or (gx is fx and gy is fy)
    set gx to random from 0 to cols - 1
    set gy to random from 0 to rows - 1
  end
  set gold to yes
  set gold_until to t + 7
  do schedule 0, 1568, 40
  do schedule 0.07, 2093, 60
end

to eat_food
  add 1 to eaten
  add level to score
  set score_flash to t + 0.25
  do burst fx * cell + cell / 2, top + fy * cell + cell / 2, 26, food_color
  do float_text fx * cell + cell / 2, top + fy * cell - 2, "+" + level, yellow
  do eat_sound
  if eaten mod 5 is 0 then do level_up
  if eaten mod 4 is 0 and not gold then do place_gold
  do place_food
end

to eat_gold
  set gold to no
  add 5 * level to score
  set score_flash to t + 0.4
  do burst gx * cell + cell / 2, top + gy * cell + cell / 2, 44, yellow
  do burst gx * cell + cell / 2, top + gy * cell + cell / 2, 16, white
  do float_text gx * cell + cell / 2, top + gy * cell - 2, "+" + (5 * level) + " BONUS", yellow
  count gn from 0 to 4
    do schedule gn * 0.045, 784 * (1.26 ^ gn), 70
  end
end

to level_up
  add 1 to level
  if steps_per_s is less than speed + 9 then add 1 to steps_per_s
  set banner_until to t + 1.6
  set flash_until to t + 0.12
  do schedule 0.2, 523, 110
  do schedule 0.3, 659, 110
  do schedule 0.4, 784, 110
  do schedule 0.5, 1047, 280
end

note =================================================================
note  keys
note =================================================================

to read_keys
  repeat 4 times
    set kk to key
    if kk is "" then leave loop
    if kk is "p" then do toggle_pause
    if kk is "up" then do queue_turn 0, -1
    if kk is "down" then do queue_turn 0, 1
    if kk is "left" then do queue_turn -1, 0
    if kk is "right" then do queue_turn 1, 0
  end
end

to queue_turn tx, ty
  note compare with the last turn already waiting, so two quick presses both count
  set lx to ddx
  set ly to ddy
  set waiting to length of qdx
  if waiting is more than 0 then
    set lx to item waiting of qdx
    set ly to item waiting of qdy
  end
  note no turning back into your own neck, and no double presses
  if tx is -lx and ty is -ly then give back no
  if tx is lx and ty is ly then give back no
  if waiting is at least 2 then give back no
  add tx to end of qdx
  add ty to end of qdy
  sound 900 for 10 ms
  give back yes
end

to toggle_pause
  if dead then give back no
  set paused to not paused
  if paused then
    set pause_frac to t - last_step
    sound 440 for 70 ms
  otherwise
    sound 660 for 70 ms
  end
  give back yes
end

note =================================================================
note  sound: notes are scheduled ahead, so melodies never pause the game
note =================================================================

to schedule sdelay, sfreq, sms
  count qi from 1 to 24
    if item qi of sq_t is less than 0 then
      set item qi of sq_t to t + sdelay
      set item qi of sq_f to sfreq
      set item qi of sq_m to sms
      leave loop
    end
  end
end

to run_sounds
  count ri from 1 to 24
    set rt to item ri of sq_t
    if rt is at least 0 and rt is at most t then
      sound item ri of sq_f for item ri of sq_m ms
      set item ri of sq_t to -1
    end
  end
end

to eat_sound
  note a quick rising arpeggio that climbs higher each level
  set eb to 523 * (1 + (level - 1) * 0.08)
  do schedule 0, eb, 60
  do schedule 0.05, eb * 1.26, 60
  do schedule 0.1, eb * 1.5, 90
end

to start_sound
  do schedule 0, 523, 70
  do schedule 0.08, 659, 70
  do schedule 0.16, 784, 70
  do schedule 0.24, 1047, 150
end

to crash_sound
  do schedule 0, 98, 500
  do schedule 0, 392, 140
  do schedule 0.14, 330, 140
  do schedule 0.28, 262, 140
  do schedule 0.42, 196, 420
end

note =================================================================
note  effects: sparks and floating points
note =================================================================

to setup
  set pool to 220
  make list ppx
  make list ppy
  make list pvx
  make list pvy
  make list plife
  make list pcol
  repeat pool times
    add 0 to end of ppx
    add 0 to end of ppy
    add 0 to end of pvx
    add 0 to end of pvy
    add 0 to end of plife
    add 0 to end of pcol
  end
  make list ftx
  make list fty
  make list ftl
  make list ftt
  make list ftc
  repeat 8 times
    add 0 to end of ftx
    add 0 to end of fty
    add 0 to end of ftl
    add "" to end of ftt
    add 0 to end of ftc
  end
  make list sq_t
  make list sq_f
  make list sq_m
  repeat 24 times
    add -1 to end of sq_t
    add 0 to end of sq_f
    add 0 to end of sq_m
  end
  make list stx
  make list sty
  make list sph
  repeat 60 times
    add random from 0 to 319 to end of stx
    add random from top to 199 to end of sty
    add random * 6.28 to end of sph
  end
end

to burst bx0, by0, bcount, bcol
  set made to 0
  count bi from 1 to pool
    if item bi of plife is at most 0 then
      set ba to random * 6.2832
      set bs to 0.5 + random * 2.4
      set item bi of ppx to bx0
      set item bi of ppy to by0
      set item bi of pvx to cos(ba) * bs
      set item bi of pvy to sin(ba) * bs - 0.8
      set item bi of plife to 24 + random from 0 to 22
      set item bi of pcol to bcol
      add 1 to made
      if made is at least bcount then leave loop
    end
  end
end

to float_text fx0, fy0, msg, col
  count fi from 1 to 8
    if item fi of ftl is at most 0 then
      set item fi of ftx to fx0
      set item fi of fty to fy0
      set item fi of ftl to 50
      set item fi of ftt to msg
      set item fi of ftc to col
      leave loop
    end
  end
end

note =================================================================
note  drawing
note =================================================================

to draw_frame
  clear screen
  do draw_stars
  do draw_aurora yes
  do draw_board
  do draw_food
  if gold then do draw_gold
  if not dead then do draw_snake
  do draw_particles not paused
  do draw_floats not paused
  do draw_hud
  if t is less than banner_until then do draw_banner
  if t is less than flash_until then do draw_flash
  if paused then do draw_paused
end

to draw_stars
  count si from 1 to length of stx
    set tw to sin(t * 3 + item si of sph)
    if tw is more than 0.6 then
      dot at item si of stx, item si of sty in white
    otherwise if tw is more than -0.2 then
      dot at item si of stx, item si of sty in dark grey
    end
  end
end

to draw_aurora soft
  note three slow curtains of light, each a wave made of short vertical strokes.
  note soft (during play): dotted strokes, half as bright, so the snake stands out
  count ab from 0 to 2
    set ac to item ab + 1 of aurora_colors
    count ax from 0 to 106
      set wx to ax * 3
      set wy to 52 + ab * 34 + sin(wx * 0.017 + t * (0.5 + ab * 0.22) + ab * 2) * 16 + sin(wx * 0.05 - t * 1.3) * 5
      set wl to 8 + ab * 4 + sin(wx * 0.08 + t * 2) * 4
      if soft then
        count ay from 0 to wl by 3
          dot at wx, wy + ay + ax mod 2 in ac
        end
      otherwise
        line from wx, wy to wx, wy + wl in ac
      end
    end
  end
end

to draw_board
  note faint dots where the cells meet, and a border that breathes between two colours
  note (own counter names: loop counters are shared, and gx, gy hold the golden star)
  count bgy from 1 to rows - 1
    count bgx from 1 to cols - 1
      dot at bgx * cell + ox, top + bgy * cell + oy in dark grey
    end
  end
  set bc to blue
  if sin(t * 2.5) is more than 0 then set bc to cyan
  box at ox, top + oy size cols * cell by rows * cell in bc
end

to draw_food
  set fcx to fx * cell + cell / 2 + ox
  set fcy to top + fy * cell + cell / 2 + oy
  set pr to 3 + sin(t * 7) * 1.4
  circle at fcx, fcy size pr + 3 + sin(t * 7) in red
  count fr from 0 to pr
    circle at fcx, fcy size fr in food_color
  end
  dot at fcx - 1, fcy - 1 in white
  note three sparks circle the food
  count fo from 0 to 2
    set fa to t * 3 + fo * 2.094
    dot at fcx + cos(fa) * 9, fcy + sin(fa) * 9 in yellow
  end
end

to draw_gold
  set glife to gold_until - t
  note it blinks for its last two seconds
  if glife is more than 2 or (t * 8) mod 2 is less than 1 then
    set gcx to gx * cell + cell / 2 + ox
    set gcy to top + gy * cell + cell / 2 + oy
    note the ring shrinks as time runs out
    circle at gcx, gcy size 3 + glife * 1.5 in brown
    count gk from 0 to 3
      set ga to t * 4 + gk * 1.5708
      line from gcx, gcy to gcx + cos(ga) * 6, gcy + sin(ga) * 6 in yellow
    end
    filled box at gcx - 1, gcy - 1 size 3 by 3 in white
  end
end

to draw_snake
  set sn to length of xs
  set glide to (t - last_step) * steps_per_s
  if glide is more than 1 then set glide to 1
  set shift to floor(t * 8)
  note tail first, so each segment sits on top of the one behind it
  count si from sn to 1 by -1
    set cx0 to item si of xs
    set cy0 to item si of ys
    set qx0 to cx0
    set qy0 to cy0
    if si is at most length of pxs then
      set qx0 to item si of pxs
      set qy0 to item si of pys
    end
    set sx0 to (qx0 + (cx0 - qx0) * glide) * cell + ox
    set sy0 to top + (qy0 + (cy0 - qy0) * glide) * cell + oy
    if si is 1 then
      do draw_head sx0, sy0
    otherwise
      note segments shrink towards the tail, and the colours ripple along the body
      set ss to cell - 2 - floor(4 * si / (sn + 1))
      set inset to (cell - ss) / 2
      set sc to item ((si + shift) mod 6) + 1 of rainbow
      filled box at sx0 + inset - 1, sy0 + inset - 1 size ss + 2 by ss + 2 in sc - 8
      filled box at sx0 + inset, sy0 + inset size ss by ss in sc
      dot at sx0 + inset + 1, sy0 + inset + 1 in white
    end
  end
end

to draw_head hx0, hy0
  set hc to item ((1 + floor(t * 8)) mod 6) + 1 of rainbow
  filled box at hx0 - 2, hy0 - 2 size cell + 4 by cell + 4 in hc - 8
  filled box at hx0 - 1, hy0 - 1 size cell + 2 by cell + 2 in hc
  set hmx to hx0 + cell / 2
  set hmy to hy0 + cell / 2
  note the side direction is a quarter turn from where the snake is heading
  set psx to -ddy
  set psy to ddx
  set blink to t mod 3.3 is less than 0.12
  count es from -1 to 1 by 2
    set ex to hmx + ddx * 2 + psx * 2.5 * es
    set ey to hmy + ddy * 2 + psy * 2.5 * es
    if blink then
      filled box at ex - 1, ey size 3 by 1 in black
    otherwise
      filled box at ex - 1, ey - 1 size 3 by 3 in white
      dot at ex + ddx, ey + ddy in black
    end
  end
  note a forked tongue that flicks out now and then
  if t mod 1.7 is less than 0.22 then
    set tx0 to hmx + ddx * (cell / 2 + 1)
    set ty0 to hmy + ddy * (cell / 2 + 1)
    line from tx0, ty0 to tx0 + ddx * 4, ty0 + ddy * 4 in red
    dot at tx0 + ddx * 5 + psx, ty0 + ddy * 5 + psy in red
    dot at tx0 + ddx * 5 - psx, ty0 + ddy * 5 - psy in red
  end
end

to draw_particles moving
  count pj from 1 to pool
    set pl to item pj of plife
    if pl is more than 0 then
      set qx to item pj of ppx
      set qy to item pj of ppy
      set pc to item pj of pcol
      note sparks cool to a darker shade before they vanish
      if pl is less than 12 and pc is at least 9 then set pc to pc - 8
      if pl is more than 14 then
        filled box at qx, qy size 2 by 2 in pc
      otherwise
        dot at qx, qy in pc
      end
      if moving then
        set item pj of ppx to qx + item pj of pvx
        set item pj of ppy to qy + item pj of pvy
        set item pj of pvx to item pj of pvx * 0.96
        set item pj of pvy to item pj of pvy * 0.96 + 0.08
        set item pj of plife to pl - 1
      end
    end
  end
end

to draw_floats moving
  count fi from 1 to 8
    set fl to item fi of ftl
    if fl is more than 0 then
      set msg to item fi of ftt
      set fc to item fi of ftc
      if fl is less than 15 and fc is at least 9 then set fc to fc - 8
      write msg at (item fi of ftx) - (length of msg) * 4 + 1, (item fi of fty) + 1 in black
      write msg at (item fi of ftx) - (length of msg) * 4, item fi of fty in fc
      if moving then
        set item fi of fty to (item fi of fty) - 0.6
        set item fi of ftl to fl - 1
      end
    end
  end
end

to draw_hud
  filled box at 0, 0 size 320 by top in black
  line from 0, top - 1 to 319, top - 1 in dark grey
  set scol to white
  if t is less than score_flash then set scol to yellow
  write "SCORE " + score at 6, 6 in scol
  write "BEST " + best at 104, 6 in light grey
  write "LEVEL " + level at 184, 6 in light cyan
  write "x" + (length of xs) at 272, 6 in item ((floor(t * 8)) mod 6) + 1 of rainbow
end

to draw_banner
  set bt to "LEVEL " + level
  filled box at 104, 88 size 112 by 28 in black
  box at 104, 88 size 112 by 28 in item ((floor(t * 12)) mod 6) + 1 of rainbow
  box at 106, 90 size 108 by 24 in dark grey
  do wavy_text bt, 160, 98, 2
end

to draw_flash
  box at 0, top size 320 by 200 - top in white
  box at 1, top + 1 size 318 by 198 - top in white
  box at 2, top + 2 size 316 by 196 - top in light grey
end

to draw_paused
  filled box at 112, 90 size 96 by 22 in black
  box at 112, 90 size 96 by 22 in light cyan
  do centered "PAUSED", 97, white
end

to draw_gameover
  set blinkon to (t * 2) mod 2 is less than 1.3
  filled box at 64, 64 size 192 by 78 in black
  box at 64, 64 size 192 by 78 in item ((floor(t * 10)) mod 6) + 1 of rainbow
  box at 66, 66 size 188 by 74 in dark grey
  do wavy_text "GAME OVER", 160, 76, 2
  do centered "SCORE " + score, 98, white
  if new_best then
    if blinkon then do centered "NEW BEST!", 112, yellow
  otherwise
    do centered "BEST " + best, 112, light grey
  end
  if blinkon then do centered "press space", 126, light cyan
end

note ---- text helpers --------------------------------------------------

to centered msg, cy, col
  write msg at 160 - (length of msg) * 4, cy in col
end

to wavy_text msg, cx, cy, amp
  note each letter bobs on its own wave and takes the next colour of the rainbow
  set wn to length of msg
  set wx0 to cx - wn * 4
  count wi from 1 to wn
    set wch to part(msg, wi, 1)
    set wy to cy + sin(t * 5 + wi * 0.45) * amp
    set wc to item ((wi + floor(t * 10)) mod 6) + 1 of rainbow
    write wch at wx0 + (wi - 1) * 8 + 1, wy + 1 in wc - 8
    write wch at wx0 + (wi - 1) * 8, wy in wc
  end
end

note =================================================================
note  title screen: a demo snake glides in a figure eight
note =================================================================

to title_screen
  forever
    set prev_t to t
    set t to time
    set kk to key
    if kk is "space" then leave loop
    clear screen
    do draw_stars
    do draw_aurora no
    count di from 22 to 0 by -1
      set dp to t * 1.5 - di * 0.11
      set dxp to 160 + sin(dp) * 118
      set dyp to 122 + sin(dp * 2) * 32
      set dcol to item ((di + floor(t * 8)) mod 6) + 1 of rainbow
      set dsz to 9 - floor(di / 4)
      filled box at dxp - dsz / 2 - 1, dyp - dsz / 2 - 1 size dsz + 2 by dsz + 2 in dcol - 8
      filled box at dxp - dsz / 2, dyp - dsz / 2 size dsz by dsz in dcol
      if di is 0 then
        dot at dxp - 2, dyp - 2 in black
        dot at dxp + 2, dyp - 2 in black
      end
    end
    do wavy_text "HARSHIV'S SNAKE", 160, 36, 3
    do centered "N E O N   D R I F T", 54, light cyan
    if (t * 2) mod 2 is less than 1.3 then do centered "press space to start", 172, white
    do centered "arrows steer   P pauses", 186, dark grey
    do run_sounds
    wait
  end
end
