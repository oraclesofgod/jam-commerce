# JAM design foundation

## Locked creative direction

JAM is a premium, contemporary digital boutique with a restrained futuristic edge. Its visual language combines editorial luxury, clear product commerce, deliberate interaction and a distinctive brand system.

The design must feel authored and commercially credible. Avoid generic AI-looking imagery, interchangeable luxury templates, excessive gradients, decorative clutter, fake inventory, and effects that compete with the products.

The final logo is intentionally pending. Keep the wordmark replaceable without changing layout.

## Locked colour palette

| Token | Hex | Role |
|---|---|---|
| Ink | `#17232C` | Primary text, dark surfaces, high-contrast actions |
| Warm paper | `#F8F7F4` | Primary page canvas |
| Soft white | `#FFFEFA` | Cards and clean content surfaces |
| Sky blue | `#A9D8ED` | Brand accent and soft visual fields |
| Deep sky | `#5D9FBD` | Links, emphasis and accessible accent use |
| Muted pink | `#E9A9B9` | Secondary accent and signature details |
| Hairline | `#E7E5DF` | Borders and quiet dividers |
| Muted text | `#65717A` | Secondary information |

Sky blue and pink are identity accents, not mandatory backgrounds on every component. The neutral foundation must remain dominant. Maintain readable contrast; use deep sky rather than pale sky for small text and controls.

## Creative references and transferable principles

- Loop: needs-based discovery, guided product matching, education and purchase reassurance.
- Oura: clear product value, variant presentation, comparison and confidence-building details.
- Aesop: editorial restraint, considered typography, product storytelling and tactile art direction.
- Nothing: consistent visual codes, distinctive graphic language and confident product communication.

These are reference patterns, not templates to copy. JAM's catalogue breadth and Nigerian commerce context require its own information architecture.

## Commerce experience principles

1. Make discovery possible by department, product type, brand and meaningful attributes.
2. Make product cards informative without overloading them.
3. Product detail pages must communicate variants, price, availability, product facts, delivery and returns.
4. Search, filters, cart and checkout must be obvious and usable without animation.
5. Never fabricate product names, photography, prices, reviews, stock or claims.
6. Keep payment and customer-account features disabled until their integrations and operational policies are implemented.

## Responsive and performance principles

- Mobile-first implementation; do not treat mobile as a compressed desktop layout.
- Support narrow phones, large phones, tablets, laptops and wide desktops.
- Prioritise thumb reach, readable type, comfortable tap targets and clear sticky purchase controls.
- Use responsive AVIF/WebP images, intrinsic dimensions, lazy loading below the fold and deliberate art direction per breakpoint.
- Keep interaction JavaScript proportionate; use CSS for simple transitions and reserve heavier motion/3D for places where it materially improves product understanding.
- Respect `prefers-reduced-motion`.
- Navigation, product information, cart and checkout must remain functional when motion is disabled or JavaScript is constrained.

## Typography

- Editorial display: Playfair Display (provisional).
- Interface and body: DM Sans (provisional).
- Review licensing, rendering, legibility and brand fit before final sign-off.

## Motion

- CSS for simple hover/focus and low-cost transitions.
- Motion for component-level interaction.
- GSAP/ScrollTrigger only for authored scroll-linked sequences.
- Three.js / React Three Fiber only for selective product storytelling where the performance cost is justified.
- Never make navigation, cart or checkout dependent on animation.

## Photography and media

Use authentic product photography for actual merchandise. Use commissioned or art-directed campaign photography for brand storytelling. Generated visuals may be used as clearly conceptual campaign art, never as a substitute for actual inventory photography or evidence of a product's appearance.

## Quality scorecard

Every design review and release candidate is graded out of 100:

| Dimension | Weight |
|---|---:|
| Brand distinctiveness and art direction | 15 |
| Mobile UX and responsive behaviour | 20 |
| Product discovery and information architecture | 15 |
| Product presentation and merchandising | 15 |
| Conversion, trust and checkout clarity | 15 |
| Performance and accessibility | 10 |
| Visual consistency and interaction quality | 10 |
| **Total** | **100** |

Release interpretation:
- 95–100: exceptional; release candidate.
- 90–94: strong; minor polish only.
- 80–89: usable but requires targeted improvements.
- 70–79: substantial design or UX debt.
- Below 70: do not present as release-ready.

Critical gates override the score: broken navigation, inaccessible controls, fake inventory data, mobile overflow, unusable checkout, severe performance regressions or failing production checks prevent release regardless of numerical grade.

## Asset and content dependencies

The logo and authentic product inventory photography are still pending. The interface must remain visually coherent without inventing either. Before production catalogue launch, collect verified product names, brands, descriptions, variants, prices, stock, image rights, delivery policy, returns policy and support channels.
