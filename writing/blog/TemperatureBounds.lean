import Std

/-!
低温测量中的采样间隔。使用 Lean 4.36.0 和自带的标准库。
在本文件所在目录运行 lean TemperatureBounds.lean 即可检查。

时间以秒为单位，温度以 0.01 开尔文为单位，400 代表 4.00 开尔文。
换算单位仅为简化书写，时间和温度都可以取实数值。
-/
namespace TemperatureBounds

open Lean.Grind

variable {R : Type} [CommRing R] [LE R] [LT R]
  [Std.IsLinearOrder R] [Std.LawfulOrderLT R] [OrderedRing R]

/-- 在一次读数为 400 的采样中，cold 为冷台温度，sample 为样品温度。
    假定温度计的总误差至多为 1，样品和冷台的温差至多为 3。 -/
def AtReading (cold sample : R) : Prop :=
  (399 ≤ cold ∧ cold ≤ 401) ∧ (-3 ≤ sample - cold ∧ sample - cold ≤ 3)

/-- T 给出样品随时间变化的温度。在相隔 gap 秒的两次采样之间，
    任取两个时刻，温差至多为每秒 0.02 开尔文乘以时间差。 -/
def RateBound (T : R → R) (gap : R) : Prop :=
  ∀ a b : R, 0 ≤ a → a ≤ b → b ≤ gap →
    -(2 * (b - a)) ≤ T b - T a ∧ T b - T a ≤ 2 * (b - a)

theorem atSample {cold sample : R} (obs : AtReading cold sample) :
    396 ≤ sample ∧ sample ≤ 404 := by
  unfold AtReading at obs
  grind

/-- 相邻两次采样相隔至多一秒，样品在其间始终处于目标温区。 -/
theorem betweenSamples {T : R → R} {gap cold₀ cold₁ : R}
    (first : AtReading cold₀ (T 0)) (last : AtReading cold₁ (T gap))
    (rate : RateBound T gap) (spacing : gap ≤ 1)
    (t : R) (ht : 0 ≤ t) (ht' : t ≤ gap) :
    395 ≤ T t ∧ T t ≤ 405 := by
  have start := atSample first
  have finish := atSample last
  have fromStart := rate 0 t (by grind) ht ht'
  have toFinish := rate t gap ht ht' (by grind)
  by_cases nearer : 2 * t ≤ gap <;> grind

/-- 两秒内先升温再降温的反例，峰值出现在第一秒末。 -/
def excursion [DecidableLE R] (t : R) : R :=
  if t ≤ 1 then 404 + 2 * t else 404 + 2 * (2 - t)

/-- 两条曲线的端点相同，均符合读数与变化速率的约束，第二条在中点越界。 -/
theorem missedPeak [DecidableLE R] :
    AtReading (401 : R) 404 ∧
    excursion (0 : R) = 404 ∧ excursion (2 : R) = 404 ∧
    RateBound (R := R) (fun _ => 404) 2 ∧ RateBound (R := R) excursion 2 ∧
    excursion (1 : R) = 406 ∧ (405 : R) < excursion 1 := by
  unfold AtReading RateBound excursion
  grind

end TemperatureBounds
