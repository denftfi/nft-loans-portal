import { render } from "@testing-library/react";

import RentalAsset from "./rental-asset";

describe("RentalAsset", () => {
  it("should render successfully", () => {
    const { baseElement } = render(<RentalAsset />);
    expect(baseElement).toBeTruthy();
  });
});
