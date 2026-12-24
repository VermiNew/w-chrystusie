/**
 * "Wesprzyj projekt": the yearly cost and how much of it is already covered.
 * There is no server behind this: after checking the payment service, update `collected`
 * and `updatedAt` by hand and publish. The progress bar shows exactly these numbers.
 */
export const support = {
  /** Link to the payment page (e.g. a buycoffee.to profile). Empty = no payment button yet. */
  url: '',
  /** Name of the payment service shown on the button. */
  serviceName: 'BuyCoffee.to',
  /** Year the money is collected for. */
  period: '2027',
  /** Yearly cost in PLN. */
  goal: 70,
  /** Collected so far for `period`, in PLN. */
  collected: 0,
  /** Day `collected` was last checked (YYYY-MM-DD). */
  updatedAt: '2026-12-23',
}

export const supportProgress = Math.min(1, support.goal > 0 ? support.collected / support.goal : 0)
