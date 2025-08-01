import { render } from "@testing-library/react";

import RentAssetFilter from "./rent-asset-filter";

describe("LenderAssetFilter", () => {
  it("should render successfully", () => {
    const { baseElement } = render(<RentAssetFilter />);
    expect(baseElement).toBeTruthy();
  });
});
