import { render } from "@testing-library/react";

import RentalForm from "./rental-form";

describe("RentalForm", () => {
  it("should render successfully", () => {
    const { baseElement } = render(<RentalForm />);
    expect(baseElement).toBeTruthy();
  });
});
