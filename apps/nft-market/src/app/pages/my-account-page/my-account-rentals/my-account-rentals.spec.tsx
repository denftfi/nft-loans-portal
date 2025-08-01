import { render } from "@testing-library/react";

import MyAccountRentals from "./my-account-rentals";

describe("MyAccountRentals", () => {
  it("should render successfully", () => {
    const { baseElement } = render(<MyAccountRentals />);
    expect(baseElement).toBeTruthy();
  });
});
