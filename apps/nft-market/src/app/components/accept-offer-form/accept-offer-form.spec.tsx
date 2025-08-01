import { render } from "@testing-library/react";

import AcceptOfferForm from "./accept-offer-form";

describe("InputItem", () => {
  it("should render successfully", () => {
    const { baseElement } = render(<AcceptOfferForm />);
    expect(baseElement).toBeTruthy();
  });
});
