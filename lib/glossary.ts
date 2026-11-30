export const GLOSSARY = {
  RTO: "Return to origin. A cash-on-delivery order the customer refuses at the door. It never reached them, so it is not a customer return.",
  ROAS: "Return on ad spend. Revenue divided by what the ad cost. Meta reports it before any returns.",
  "ROAS after returns": "Revenue left after returned orders, reverse pickup, repacking and seconds-sale losses, divided by spend. Revenue-based, not contribution margin.",
  COD: "Cash on delivery. The customer pays when the parcel arrives.",
  "QC grade": "The warehouse check on a returned bag. A is unused, B is repacked and sold at full price, C is sold as seconds.",
  "Attribution confidence": "How sure we are which ad drove the order. High is a creator discount code, Medium is a UTM link, Low is a survey answer.",
  Bracketing: "Ordering two or more versions, planning to keep one and return the rest.",
  "Contribution margin": "What is left of revenue after product, shipping, returns and marketing costs.",
  UTM: "A tag on a link that says which ad the visitor came from.",
  "Reverse transit": "Returned bags on their way back to the warehouse. They cannot be sold until they arrive.",
  CAPI: "Meta's Conversions API. A server connection that can tell Meta about refunds as well as purchases.",
  AOV: "Average order value.",
} as const;

export type GlossaryTerm = keyof typeof GLOSSARY;
