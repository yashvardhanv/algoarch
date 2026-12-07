//! Gradient descent on the ill-conditioned bowl of lesson ai28: f(x, y) = 0.5 x^2 + 12.5 y^2, start (1, 1), 100 steps.
//! SGD (lr 0.07), Momentum (lr 0.1, mu 0.5) and Adam (lr 0.1), with the lesson's update rules.
//! A 3D wireframe of the bowl orbits slowly; each optimizer rolls down it and leaves a trail.
//! Build with `--features portrait` for the 1080x1920 reel layout.
use fframes::{AudioMap, Color, Duration, FFramesContext, Frame, Svgr, Video, include_media_dir};

include_media_dir!(pub struct GradientDescentMedia, "media");

#[cfg(not(feature = "portrait"))]
pub const WIDTH: usize = 1920;
#[cfg(not(feature = "portrait"))]
pub const HEIGHT: usize = 1080;
#[cfg(feature = "portrait")]
pub const WIDTH: usize = 1080;
#[cfg(feature = "portrait")]
pub const HEIGHT: usize = 1920;

const W: f32 = WIDTH as f32;
const H: f32 = HEIGHT as f32;
const PORTRAIT: bool = HEIGHT > WIDTH;
/// 1.0 at the short side = 1080.
const U: f32 = (if WIDTH < HEIGHT { WIDTH } else { HEIGHT }) as f32 / 1080.0;

const FONT: &str = "DM Sans";
const WEIGHT: u16 = 500;
const SECONDS: f32 = 30.0;
const STEPS: usize = 100;

const BG: &str = "#070b1a";
const INK: &str = "#e8ecff";
const MUTED: &str = "#8b93b8";
const RED: &str = "#fb7185";
const AMBER: &str = "#fbbf24";
const GREEN: &str = "#34d399";
const RAMP: [&str; 6] = ["#3730a3", "#4338ca", "#4f46e5", "#6366f1", "#818cf8", "#c7d2fe"];

type P = [f64; 3]; // x, y, loss

fn loss(x: f64, y: f64) -> f64 {
    0.5 * x * x + 12.5 * y * y
}

fn run_sgd(lr: f64) -> Vec<P> {
    let (mut x, mut y) = (1.0, 1.0);
    let mut out = vec![[x, y, loss(x, y)]];
    for _ in 0..STEPS {
        let (gx, gy) = (x, 25.0 * y);
        x -= lr * gx;
        y -= lr * gy;
        out.push([x, y, loss(x, y)]);
    }
    out
}

fn run_momentum(lr: f64, mu: f64) -> Vec<P> {
    let (mut x, mut y, mut vx, mut vy) = (1.0, 1.0, 0.0, 0.0);
    let mut out = vec![[x, y, loss(x, y)]];
    for _ in 0..STEPS {
        let (gx, gy) = (x, 25.0 * y);
        vx = mu * vx + gx;
        vy = mu * vy + gy;
        x -= lr * vx;
        y -= lr * vy;
        out.push([x, y, loss(x, y)]);
    }
    out
}

fn run_adam(lr: f64) -> Vec<P> {
    let (b1, b2, eps) = (0.9_f64, 0.999_f64, 1e-8_f64);
    let (mut p, mut m, mut s) = ([1.0_f64, 1.0], [0.0_f64; 2], [0.0_f64; 2]);
    let mut out = vec![[p[0], p[1], loss(p[0], p[1])]];
    for t in 1..=STEPS {
        let g = [p[0], 25.0 * p[1]];
        for i in 0..2 {
            m[i] = b1 * m[i] + (1.0 - b1) * g[i];
            s[i] = b2 * s[i] + (1.0 - b2) * g[i] * g[i];
            let mh = m[i] / (1.0 - b1.powi(t as i32));
            let sh = s[i] / (1.0 - b2.powi(t as i32));
            p[i] -= lr * mh / (sh.sqrt() + eps);
        }
        out.push([p[0], p[1], loss(p[0], p[1])]);
    }
    out
}

fn clamp01(x: f32) -> f32 {
    x.clamp(0.0, 1.0)
}
fn ease_out(x: f32) -> f32 {
    1.0 - (1.0 - clamp01(x)).powi(3)
}
fn ease_io(x: f32) -> f32 {
    let x = clamp01(x);
    x * x * (3.0 - 2.0 * x)
}
/// 0 before `a`, fades in over `f` seconds, holds, fades out over `f` seconds ending at `b`.
fn win(t: f32, a: f32, b: f32, f: f32) -> f32 {
    clamp01((t - a) / f).min(clamp01((b - t) / f))
}

struct Cam {
    yaw: f32,
    cx: f32,
    cy: f32,
    scale: f32,
}
const PITCH: f32 = 0.9;
const ZK: f32 = 0.075; // height of the surface per unit of loss

impl Cam {
    fn project(&self, x: f32, y: f32, z: f32) -> (f32, f32) {
        let (s, c) = self.yaw.sin_cos();
        let xr = x * c - y * s;
        let yr = x * s + y * c;
        (self.cx + xr * self.scale, self.cy + (yr * PITCH.sin() - z * PITCH.cos()) * self.scale)
    }
    fn on_surface(&self, p: &P) -> (f32, f32) {
        self.project(p[0] as f32, p[1] as f32, ZK * p[2] as f32)
    }
}

fn path_xy(pts: &[(f32, f32)]) -> String {
    let mut d = String::new();
    for (i, (x, y)) in pts.iter().enumerate() {
        d.push_str(&format!("{}{:.1} {:.1} ", if i == 0 { "M" } else { "L" }, x, y));
    }
    d
}

pub struct GradientDescentVideo<'a> {
    pub media: &'a GradientDescentMedia,
    runs: [Vec<P>; 3],
}

impl<'a> GradientDescentVideo<'a> {
    pub fn new(media: &'a GradientDescentMedia, _title: &str) -> Self {
        Self { media, runs: [run_sgd(0.07), run_momentum(0.1, 0.5), run_adam(0.1)] }
    }

    /// Fractional step (0..=100) of optimizer `i` at time `t`: SGD 8 to 15 s, Momentum 15 to 21 s, Adam 21 to 27 s.
    fn progress(i: usize, t: f32) -> f32 {
        let (a, b) = [(8.0, 15.0), (15.0, 21.0), (21.0, 27.0)][i];
        ease_io((t - a) / (b - a)) * STEPS as f32
    }

    /// Position on the path at a fractional step, and the polyline up to it.
    fn trail(&self, i: usize, step: f32, cam: &Cam) -> (Vec<(f32, f32)>, (f32, f32), f64) {
        let path = &self.runs[i];
        let whole = (step.floor() as usize).min(STEPS);
        let frac = (step - whole as f32) as f64;
        let mut pts: Vec<(f32, f32)> = path[..=whole].iter().map(|p| cam.on_surface(p)).collect();
        let mut cur = path[whole];
        if whole < STEPS {
            let n = path[whole + 1];
            cur = [cur[0] + (n[0] - cur[0]) * frac, cur[1] + (n[1] - cur[1]) * frac, cur[2] + (n[2] - cur[2]) * frac];
            pts.push(cam.on_surface(&cur));
        }
        let head = *pts.last().unwrap();
        (pts, head, cur[2])
    }
}

impl std::fmt::Debug for GradientDescentVideo<'_> {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("GradientDescentVideo").finish()
    }
}

impl Video for GradientDescentVideo<'_> {
    const FPS: usize = 30;
    const WIDTH: usize = WIDTH;
    const HEIGHT: usize = HEIGHT;
    const BACKGROUND_COLOR: Color = Color::BLACK;

    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(SECONDS)
    }

    fn audio(&self) -> AudioMap<'_> {
        AudioMap::none()
    }

    fn render_frame<'a>(&'a self, frame: Frame, _ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = frame.seconds() as f32;

        // ---- camera and layout
        let (cx, cy, scale) = if PORTRAIT { (W * 0.5, H * 0.36, W * 0.20) } else { (W * 0.37, H * 0.58, H * 0.215) };
        let cam = Cam { yaw: 0.42 + 0.34 * (t * 0.14).sin(), cx, cy, scale };

        // ---- the bowl: wireframe in six height bands, plus floor contours
        let surf_a = ease_out((t - 2.6) / 1.6);
        let n = 22;
        let m = 44;
        let r = 1.32_f32;
        let mut bands: Vec<String> = vec![String::new(); 6];
        let mut seg = |x0: f32, y0: f32, x1: f32, y1: f32| {
            let f = loss(((x0 + x1) / 2.0) as f64, ((y0 + y1) / 2.0) as f64) as f32;
            let band = (((f / 19.0).sqrt() * 6.0) as usize).min(5);
            let a = cam.project(x0, y0, ZK * loss(x0 as f64, y0 as f64) as f32);
            let b = cam.project(x1, y1, ZK * loss(x1 as f64, y1 as f64) as f32);
            bands[band].push_str(&format!("M{:.1} {:.1} L{:.1} {:.1} ", a.0, a.1, b.0, b.1));
        };
        for i in 0..=n {
            let u = -r + 2.0 * r * i as f32 / n as f32;
            for j in 0..m {
                let v0 = -r + 2.0 * r * j as f32 / m as f32;
                let v1 = -r + 2.0 * r * (j + 1) as f32 / m as f32;
                seg(v0, u, v1, u);
                seg(u, v0, u, v1);
            }
        }
        let mut contours = String::new();
        for c in [0.04_f32, 0.12, 0.28, 0.5, 0.8] {
            let (ax, ay) = ((2.0 * c).sqrt(), (c / 12.5).sqrt()); // semi-axes of 0.5x^2 + 12.5y^2 = c
            let pts: Vec<(f32, f32)> = (0..=72)
                .map(|k| {
                    let a = k as f32 / 72.0 * std::f32::consts::TAU;
                    cam.project(ax * a.cos(), ay * a.sin(), 0.0)
                })
                .collect();
            contours.push_str(&path_xy(&pts));
        }
        let (b0, b1, b2, b3, b4, b5) = (bands[0].clone(), bands[1].clone(), bands[2].clone(), bands[3].clone(), bands[4].clone(), bands[5].clone());

        // ---- the three runs
        let appear = [7.4_f32, 14.4, 20.4];
        let mut trails: Vec<String> = Vec::new();
        let mut heads = [(0.0_f32, 0.0_f32); 3];
        let mut losses = [0.0_f64; 3];
        let mut steps = [0.0_f32; 3];
        let mut alphas = [0.0_f32; 3];
        for i in 0..3 {
            let st = Self::progress(i, t);
            let (pts, head, l) = self.trail(i, st, &cam);
            trails.push(path_xy(&pts));
            heads[i] = head;
            losses[i] = l;
            steps[i] = st;
            alphas[i] = clamp01((t - appear[i]) / 0.6);
        }

        // ---- text blocks
        let title_a = win(t, 0.2, 3.2, 0.6);
        let title_rise = (1.0 - ease_out((t - 0.2) / 1.0)) * 60.0 * U;
        let formula_a = win(t, 4.0, 8.0, 0.6);
        let cap1 = win(t, 8.0, 14.6, 0.5);
        let cap2 = win(t, 15.0, 20.6, 0.5);
        let cap3 = win(t, 21.0, 26.6, 0.5);
        let outro = clamp01((t - 27.2) / 0.8);
        let panel_a = clamp01((t - 7.0) / 0.8);

        let (px, py, row_h) = if PORTRAIT { (W * 0.08, H * 0.665, H * 0.075) } else { (W * 0.70, H * 0.30, H * 0.155) };
        let name_size = 40.0 * U;
        let rule_size = 27.0 * U;
        let loss_size = 34.0 * U;
        let loss_x = if PORTRAIT { W * 0.92 } else { W * 0.95 };
        let fmt = |v: f64| format!("{:.2e}", v);

        let (l0, l1, l2) = (fmt(losses[0]), fmt(losses[1]), fmt(losses[2]));
        let step_now = steps[0].max(steps[1]).max(steps[2]).round() as usize;
        let step_txt = format!("step {} / {}", step_now, STEPS);
        let (t0, t1, t2) = (trails[0].clone(), trails[1].clone(), trails[2].clone());

        let cap_x = if PORTRAIT { W * 0.5 } else { W * 0.37 };
        let cap_y = if PORTRAIT { H * 0.60 } else { H * 0.93 };
        let cap_size = 38.0 * U;
        let title_size = if PORTRAIT { 104.0 * U } else { 132.0 * U };

        fframes::svgr!(
            <svg xmlns="http://www.w3.org/2000/svg" viewBox={format!("0 0 {WIDTH} {HEIGHT}")} width={WIDTH} height={HEIGHT}>
                <defs>
                    <radialGradient id="halo" cx="0.5" cy="0.5" r="0.5">
                        <stop offset="0" stop-color="#6366f1" stop-opacity="0.35" />
                        <stop offset="1" stop-color="#6366f1" stop-opacity="0" />
                    </radialGradient>
                    <radialGradient id="ball" cx="0.5" cy="0.5" r="0.5">
                        <stop offset="0" stop-color="#ffffff" stop-opacity="0.95" />
                        <stop offset="0.35" stop-color="#ffffff" stop-opacity="0.35" />
                        <stop offset="1" stop-color="#ffffff" stop-opacity="0" />
                    </radialGradient>
                </defs>
                <rect width={WIDTH} height={HEIGHT} fill={BG} />
                <circle cx={cx} cy={cy} r={W * 0.42} fill="url(#halo)" opacity={surf_a} />

                <g opacity={surf_a}>
                    <path d={contours} fill="none" stroke="#a5b4fc" stroke-width={1.6 * U} opacity="0.35" />
                    <path d={b0} fill="none" stroke={RAMP[0]} stroke-width={1.6 * U} />
                    <path d={b1} fill="none" stroke={RAMP[1]} stroke-width={1.7 * U} />
                    <path d={b2} fill="none" stroke={RAMP[2]} stroke-width={1.8 * U} />
                    <path d={b3} fill="none" stroke={RAMP[3]} stroke-width={1.9 * U} />
                    <path d={b4} fill="none" stroke={RAMP[4]} stroke-width={2.0 * U} />
                    <path d={b5} fill="none" stroke={RAMP[5]} stroke-width={2.2 * U} />
                </g>

                <g opacity={alphas[0]}>
                    <path d={t0} fill="none" stroke={RED} stroke-width={5.0 * U} stroke-linecap="round" stroke-linejoin="round" />
                    <circle cx={heads[0].0} cy={heads[0].1} r={34.0 * U} fill="url(#ball)" />
                    <circle cx={heads[0].0} cy={heads[0].1} r={11.0 * U} fill={RED} />
                </g>
                <g opacity={alphas[1]}>
                    <path d={t1} fill="none" stroke={AMBER} stroke-width={5.0 * U} stroke-linecap="round" stroke-linejoin="round" />
                    <circle cx={heads[1].0} cy={heads[1].1} r={34.0 * U} fill="url(#ball)" />
                    <circle cx={heads[1].0} cy={heads[1].1} r={11.0 * U} fill={AMBER} />
                </g>
                <g opacity={alphas[2]}>
                    <path d={t2} fill="none" stroke={GREEN} stroke-width={5.0 * U} stroke-linecap="round" stroke-linejoin="round" />
                    <circle cx={heads[2].0} cy={heads[2].1} r={34.0 * U} fill="url(#ball)" />
                    <circle cx={heads[2].0} cy={heads[2].1} r={11.0 * U} fill={GREEN} />
                </g>

                <g opacity={title_a} transform={format!("translate(0 {title_rise})")}>
                    <text x={W * 0.5} y={H * 0.47} font-family={FONT} font-size={title_size} font-weight={WEIGHT} fill={INK} text-anchor="middle">"Gradient Descent"</text>
                    <rect x={W * 0.5 - 150.0 * U} y={H * 0.47 + 36.0 * U} width={300.0 * U} height={8.0 * U} rx={4.0 * U} fill="#6366f1" />
                    <text x={W * 0.5} y={H * 0.47 + 120.0 * U} font-family={FONT} font-size={46.0 * U} font-weight={WEIGHT} fill={MUTED} text-anchor="middle">"why training crawls, and three ways out"</text>
                </g>

                <g opacity={formula_a}>
                    <text x={cap_x} y={if PORTRAIT { H * 0.075 } else { H * 0.115 }} font-family={FONT} font-size={56.0 * U} font-weight={WEIGHT} fill={INK} text-anchor="middle">"f(x, y) = 0.5 x^2 + 12.5 y^2"</text>
                    <text x={cap_x} y={if PORTRAIT { H * 0.075 + 62.0 * U } else { H * 0.115 + 62.0 * U }} font-family={FONT} font-size={cap_size} font-weight={WEIGHT} fill={MUTED} text-anchor="middle">"curvature 1 along x, 25 along y: a long, narrow valley"</text>
                </g>

                <g opacity={panel_a}>
                    <circle cx={px} cy={py} r={13.0 * U} fill={RED} />
                    <text x={px + 34.0 * U} y={py + 12.0 * U} font-family={FONT} font-size={name_size} font-weight={WEIGHT} fill={INK}>"SGD"</text>
                    <text x={px + 34.0 * U} y={py + 12.0 * U + 44.0 * U} font-family={FONT} font-size={rule_size} font-weight={WEIGHT} fill={MUTED}>"p -= 0.07 * g"</text>
                    <text x={loss_x} y={py + 12.0 * U} font-family={FONT} font-size={loss_size} font-weight={WEIGHT} fill={RED} text-anchor="end" opacity={alphas[0]}>{l0}</text>

                    <circle cx={px} cy={py + row_h} r={13.0 * U} fill={AMBER} />
                    <text x={px + 34.0 * U} y={py + row_h + 12.0 * U} font-family={FONT} font-size={name_size} font-weight={WEIGHT} fill={INK}>"Momentum"</text>
                    <text x={px + 34.0 * U} y={py + row_h + 12.0 * U + 44.0 * U} font-family={FONT} font-size={rule_size} font-weight={WEIGHT} fill={MUTED}>"v = 0.5*v + g ; p -= 0.1*v"</text>
                    <text x={loss_x} y={py + row_h + 12.0 * U} font-family={FONT} font-size={loss_size} font-weight={WEIGHT} fill={AMBER} text-anchor="end" opacity={alphas[1]}>{l1}</text>

                    <circle cx={px} cy={py + 2.0 * row_h} r={13.0 * U} fill={GREEN} />
                    <text x={px + 34.0 * U} y={py + 2.0 * row_h + 12.0 * U} font-family={FONT} font-size={name_size} font-weight={WEIGHT} fill={INK}>"Adam"</text>
                    <text x={px + 34.0 * U} y={py + 2.0 * row_h + 12.0 * U + 44.0 * U} font-family={FONT} font-size={rule_size} font-weight={WEIGHT} fill={MUTED}>"p -= 0.1 * m / (sqrt(s) + eps)"</text>
                    <text x={loss_x} y={py + 2.0 * row_h + 12.0 * U} font-family={FONT} font-size={loss_size} font-weight={WEIGHT} fill={GREEN} text-anchor="end" opacity={alphas[2]}>{l2}</text>

                    <text x={loss_x} y={py - 50.0 * U} font-family={FONT} font-size={26.0 * U} font-weight={WEIGHT} fill={MUTED} text-anchor="end">{step_txt}</text>
                    <text x={px} y={py - 50.0 * U} font-family={FONT} font-size={26.0 * U} font-weight={WEIGHT} fill={MUTED}>"UPDATE RULE"</text>
                </g>

                <g opacity={cap1}>
                    <text x={cap_x} y={cap_y} font-family={FONT} font-size={cap_size} font-weight={WEIGHT} fill={INK} text-anchor="middle">"SGD: lr is capped at 0.08 by the steep direction, so x crawls"</text>
                </g>
                <g opacity={cap2}>
                    <text x={cap_x} y={cap_y} font-family={FONT} font-size={cap_size} font-weight={WEIGHT} fill={INK} text-anchor="middle">"Momentum: past gradients build speed along the valley"</text>
                </g>
                <g opacity={cap3}>
                    <text x={cap_x} y={cap_y} font-family={FONT} font-size={cap_size} font-weight={WEIGHT} fill={INK} text-anchor="middle">"Adam: a step size per coordinate, scaled by recent gradients"</text>
                </g>
                <g opacity={outro}>
                    <text x={cap_x} y={cap_y} font-family={FONT} font-size={cap_size} font-weight={WEIGHT} fill={INK} text-anchor="middle">"Same bowl, same 100 steps: the optimizer decides how far you get"</text>
                </g>
            </svg>
        )
    }
}
