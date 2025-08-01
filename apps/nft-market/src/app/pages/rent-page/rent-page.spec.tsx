import { render } from "@testing-library/react";

import RentPage from "./rent-page";

describe("RentPage", () => {
  it("should render successfully", () => {
    const { baseElement } = render(<RentPage />);
    expect(baseElement).toBeTruthy();
  });
});
