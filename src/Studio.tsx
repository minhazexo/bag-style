import { useState } from "react";
import { Icon } from "./Icon";
import Modal from "./Modal";

const email = "mehrabhossain7102@gmail.com";

/** Demo-only enquiry. No personal information is stored or submitted by the app. */
export default function Studio({ close }: { close: () => void }) {
  const [name, setName] = useState("");
  const [count, setCount] = useState("Up to 10");
  const [channel, setChannel] = useState("WhatsApp");
  const message = [
    "Hi Mehrab, I tried your Bag Bari demo and would like a quote for my shop.",
    name.trim() && "Shop: " + name.trim(),
    "Products: " + count,
    "Ordering: " + channel,
    "What would it cost and how long would it take?"
  ].filter(Boolean).join("\n");
  return (
    <Modal label="Request a storefront quote" onClose={close}>
      <section className="sf-checkout studio">
        <div className="sf-checkout-head">
          <div><p className="sf-eyebrow">BY MD MEHRAB HOSSAIN</p><h2>A store for your brand</h2></div>
          <button className="sf-close" onClick={close} aria-label="Close quote"><Icon name="close" /></button>
        </div>
        <p>Start with a mobile catalog, your photos and a WhatsApp button for each product. Add a dashboard or cash on delivery when you need it.</p>
        <div className="sf-form">
          <label>Shop name or link (optional)<input value={name} onChange={e => setName(e.target.value)} maxLength={140} /></label>
          <label>How many products?<select value={count} onChange={e => setCount(e.target.value)}>
            <option>Up to 10</option><option>11–50</option><option>Over 50</option>
          </select></label>
          <label>How will customers order?<select value={channel} onChange={e => setChannel(e.target.value)}>
            <option>WhatsApp</option><option>Cash on delivery</option><option>Both</option>
          </select></label>
          <a className="sf-btn" href={"mailto:" + email + "?subject=Storefront%20quote&body=" + encodeURIComponent(message)}>
            Draft quote request <Icon name="arrow" size={16}/>
          </a>
          <small>Review and send in your email app. You can also write to <a href={"mailto:" + email}>{email}</a>.</small>
        </div>
      </section>
    </Modal>
  );
}
