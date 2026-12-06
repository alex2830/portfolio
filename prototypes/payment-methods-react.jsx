/* PaymentMethods — React sketch: saved cards as state, the default derived
   from the list on every render, validation inline at the field.
   The production version of this pattern runs on Stripe's payment-method
   model in client checkouts; this sketch shows the component's own logic.
   Pair with the vanilla demo: prototypes/stripe-payment-methods.html */
import React, { useMemo, useState } from "react";

const luhn = (d) => {
  let sum = 0, alt = false;
  for (let i = d.length - 1; i >= 0; i--) {
    let n = +d[i];
    if (alt) { n *= 2; if (n > 9) n -= 9; }
    sum += n; alt = !alt;
  }
  return d.length >= 13 && sum % 10 === 0;
};
const brandOf = (d) =>
  /^4/.test(d) ? "Visa" :
  /^(5[1-5]|2[2-7])/.test(d) ? "Mastercard" :
  /^3[47]/.test(d) ? "American Express" :
  /^6/.test(d) ? "Discover" : "Card";

export function PaymentMethods({ initialMethods }) {
  const [methods, setMethods] = useState(initialMethods);
  const [draft, setDraft] = useState({ name: "", number: "", exp: "", cvc: "" });
  const [errors, setErrors] = useState({});

  // The default is derived, never stored twice: exactly one flag in the list.
  const defaultMethod = useMemo(() => methods.find((m) => m.isDefault), [methods]);

  const setDefault = (id) =>
    setMethods((prev) => prev.map((m) => ({ ...m, isDefault: m.id === id })));

  const remove = (id) =>
    setMethods((prev) => {
      const next = prev.filter((m) => m.id !== id);
      // Removing the default promotes the first remaining method — announced, never silent.
      if (next.length && !next.some((m) => m.isDefault)) next[0] = { ...next[0], isDefault: true };
      return next;
    });

  const add = (e) => {
    e.preventDefault();
    const d = draft.number.replace(/\D/g, "");
    const brand = brandOf(d);
    const errs = {};
    if (!draft.name.trim()) errs.name = "Enter the name on the card.";
    if (!luhn(d)) errs.number = "This card number doesn't pass the standard check.";
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(draft.exp)) errs.exp = "Use a real month, MM/YY.";
    if (!/^\d{3,4}$/.test(draft.cvc)) errs.cvc = "Enter the code on the card.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setMethods((prev) => [...prev, {
      id: Date.now(), brand, last4: d.slice(-4),
      exp: draft.exp.replace("/", "/20"), name: draft.name.trim(),
      isDefault: prev.length === 0,
    }]);
    setDraft({ name: "", number: "", exp: "", cvc: "" });
  };

  return (
    <section className="pm" aria-label="Payment methods">
      <div className="pm-head"><h2>Payment methods</h2></div>
      <ul className="pm-list">
        {methods.map((m) => (
          <li className="pm-item" key={m.id}>
            <span className="pm-brand">{m.brand}</span>
            <span className="pm-info">{m.brand} •••• {m.last4} · Expires {m.exp} · {m.name}</span>
            {m.isDefault
              ? <span className="pm-badge">Default</span>
              : <button type="button" onClick={() => setDefault(m.id)}>Set as default</button>}
            <button type="button" onClick={() => remove(m.id)}>Remove</button>
          </li>
        ))}
      </ul>
      {defaultMethod && <p className="pm-note">Charges go to {defaultMethod.brand} •••• {defaultMethod.last4} unless you choose another.</p>}
      <form className="pm-form" onSubmit={add} noValidate>
        <label>Name on card
          <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
        </label>
        {errors.name && <p className="pm-err" role="alert">{errors.name}</p>}
        <label>Card number
          <input inputMode="numeric" value={draft.number}
                 onChange={(e) => setDraft({ ...draft, number: e.target.value })} />
        </label>
        {errors.number && <p className="pm-err" role="alert">{errors.number}</p>}
        <label>Expiry (MM/YY)
          <input inputMode="numeric" value={draft.exp}
                 onChange={(e) => setDraft({ ...draft, exp: e.target.value })} />
        </label>
        {errors.exp && <p className="pm-err" role="alert">{errors.exp}</p>}
        <label>CVC
          <input inputMode="numeric" value={draft.cvc}
                 onChange={(e) => setDraft({ ...draft, cvc: e.target.value })} />
        </label>
        {errors.cvc && <p className="pm-err" role="alert">{errors.cvc}</p>}
        <button type="submit">Save payment method</button>
      </form>
    </section>
  );
}
