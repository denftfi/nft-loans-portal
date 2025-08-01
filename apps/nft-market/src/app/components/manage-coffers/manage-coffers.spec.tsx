import { render } from "@testing-library/react";

import ManageCOffers from "./manage-coffers";

describe("ManageCOffers", () => {
  it("should render successfully", () => {
    const { baseElement } = render(<ManageCOffers />);
    expect(baseElement).toBeTruthy();
  });
});
