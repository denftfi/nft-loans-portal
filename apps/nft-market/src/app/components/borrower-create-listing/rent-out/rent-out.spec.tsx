import { render } from "@testing-library/react";

import RentOut from "./rent-out";

describe("RentOut", () => {
  it("should render successfully", () => {
    const { baseElement } = render(<RentOut />);
    expect(baseElement).toBeTruthy();
  });
});
