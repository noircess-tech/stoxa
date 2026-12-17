import { paymentMethods } from '../services/paymentApi.js'

const shapes = {
  [paymentMethods.mpesa]: <><rect x="7" y="2.5" width="10" height="19" rx="2" /><path d="M10 5.5h4m-3 13h2" /></>,
  [paymentMethods.till]: <><path d="M4 11h16l1 3v6H3v-6l1-3Zm2 0V4h10v7M3 15h18M9 7h4m-2 10.5h2" /></>,
  [paymentMethods.pesalink]: <><path d="m3 9 9-5 9 5H3Zm2 3v5m5-5v5m4-5v5m5-5v5M3 20h18" /></>,
  [paymentMethods.card]: <><rect x="2.5" y="5" width="19" height="14" rx="2.5" /><path d="M3 10h18m-14 5h4" /></>,
}

export default function PaymentMethodIcon({ method }) {
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-control bg-accent/15 text-heading" aria-hidden="true">
      <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
        strokeLinecap="round" strokeLinejoin="round">{shapes[method]}</svg>
    </span>
  )
}
