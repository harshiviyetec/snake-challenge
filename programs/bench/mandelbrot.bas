note mandelbrot: the whole 320 x 200 screen, target under 2 seconds
set t to time
count py from 0 to 199
  set ci to (py - 100) / 80
  count px from 0 to 319
    set cr to (px - 220) / 100
    set zr to 0
    set zi to 0
    set n to 0
    repeat while n is less than 32 and zr * zr + zi * zi is less than 4
      set tmp to zr * zr - zi * zi + cr
      set zi to 2 * zr * zi + ci
      set zr to tmp
      add 1 to n
    end
    dot at px, py in n mod 16
  end
end
set e to time - t
say "MANDELBROT: " + e + " S"
