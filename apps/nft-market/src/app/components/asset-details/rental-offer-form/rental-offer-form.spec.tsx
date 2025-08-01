import { render } from "@testing-library/react";

import RentalOfferForm from "./rental-offer-form";

describe("RentalOfferForm", () => {
  it("should render successfully", () => {
    const { baseElement } = render(<RentalOfferForm />);
    expect(baseElement).toBeTruthy();
  });
});
