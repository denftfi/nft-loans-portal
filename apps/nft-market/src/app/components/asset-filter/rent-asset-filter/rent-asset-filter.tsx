//import style from "./lender-asset-filter.module.scss";
import {
  Box,
  Icon,
  ListSubheader,
  MenuItem,
  Select,
  SelectChangeEvent,
  Slider,
  Typography,
} from "@mui/material";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import {
  Dispatch,
  SetStateAction,
  SyntheticEvent,
  useCallback,
  useMemo,
  useState,
} from "react";
import { ListingSort } from "../../../store/reducers/interfaces";
import {
  BackendRentalRequestQueryParams,
  Collection,
} from "../../../types/backend-types";
import CollectionsFilter from "../../collections-filter/collections-filter";
import { useGetCollectionsQuery } from "../../../api/backend-api";
import style from "./rent-asset-filter.module.scss";
import { useSelector } from "react-redux";
import { RootState } from "../../../store";

export interface RentAssetFilterProps {
  query: BackendRentalRequestQueryParams;
  setQuery: Dispatch<SetStateAction<BackendRentalRequestQueryParams>>;
}

const initialPriceRange = [0, 100];

export const RentAssetFilter = ({
  query,
  setQuery,
}: RentAssetFilterProps): JSX.Element => {
  const { data: collections } = useGetCollectionsQuery(
    { sortQuery: "collection.openListingCount:DESC" },
    { refetchOnMountOrArgChange: true }
  );
  const [priceRange, setPriceRange] = useState<number[]>(initialPriceRange);
  const [collection, setCollection] = useState<Collection>({} as Collection);
  const [sort, setSort] = useState<string>(ListingSort.Recently);
  const collectionAddresses = useSelector((state: RootState) =>
    Object.values(state.rentalRequests.rentalRequests).map(
      (request) => request.collection
    )
  );

  const valuetext = (value: number) => {
    return `$${value}`;
  };

  const getSortQuery = (status: string): string => {
    switch (status) {
      case "Recent":
        return "rental_request.createdAt:DESC";
      case "Oldest":
        return "rental_request.createdAt:ASC";
      case "Highest Cost":
        return "rental_request.payAmountUSD:DESC";
      case "Lowest Cost":
        return "rental_request.payAmountUSD:ASC";
      default:
        return "";
    }
  };

  const handlePriceRangeChange = (event: Event, newValue: number | number[]) => {
    if (!event || typeof newValue === "number") return;
    setPriceRange(newValue);
  };

  const handlePriceRangeChangeCommitted = (
    event: Event | SyntheticEvent,
    newValue: number | number[]
  ) => {
    if (!event || typeof newValue === "number") return;
    setPriceRange(newValue);

    //trigger query update
    setQuery({
      ...query,
      minPrice: scaleValues(newValue)[0],
      maxPrice: scaleValues(newValue)[1],
    });
  };

  const handleSortChange = useCallback((event: SelectChangeEvent<string>) => {
    if (!event) return;
    setSort(event.target.value);

    //trigger query update
    setQuery({ ...query, sortQuery: getSortQuery(event.target.value) });
  }, []);

  useMemo(() => {
    const updatedQuery: BackendRentalRequestQueryParams = {
      ...query,
      contractAddresses: collection.contractAddress,
    };
    if (updatedQuery.contractAddresses === query.contractAddresses) return;
    setQuery(updatedQuery);
  }, [collection, JSON.stringify(query), setQuery]);

  const handleResetFilters = () => {
    handlePriceRangeChangeCommitted({ target: {} } as Event, initialPriceRange);
    handleSortChange({ target: { value: "Recent" } } as SelectChangeEvent<string>);
    setCollection({} as Collection);
  };

  const followersMarks = [
    {
      value: 0,
      scaledValue: 0,
      label: "0",
    },
    {
      value: 25,
      scaledValue: 1000,
      label: "1k",
    },
    {
      value: 50,
      scaledValue: 5000,
      label: "5k",
    },
    {
      value: 75,
      scaledValue: 50000,
      label: "50k",
    },
    {
      value: 100,
      scaledValue: 200000,
      label: "200K",
    },
  ];

  const scaleValues = (valueArray: any) => {
    return [scale(valueArray[0]), scale(valueArray[1])];
  };
  const scaleValuesMax = (valueArray: any) => {
    return scale(valueArray[1]);
  };
  const scaleValuesMin = (valueArray: any) => {
    return scale(valueArray[0]);
  };

  const scale = (value: any) => {
    const previousMarkIndex = Math.floor(value / 25);
    const previousMark = followersMarks[previousMarkIndex];
    const remainder = value % 25;
    if (remainder === 0) {
      return previousMark.scaledValue;
    }
    const nextMark = followersMarks[previousMarkIndex + 1];
    const increment = (nextMark.scaledValue - previousMark.scaledValue) / 25;
    return remainder * increment + previousMark.scaledValue;
  };

  function numFormatter(num: any) {
    if (num > 999 && num < 1000000) {
      return (num / 1000).toFixed(0) + "K"; // convert to K for number from > 1000 < 1 million
    } else if (num >= 1000000) {
      return (num / 1000000).toFixed(0) + "M"; // convert to M for number from > 1 million
    } else if (num < 900) {
      return num; // if value < 1000, nothing to do
    }
  }

  return (
    <Box sx={{ ml: "auto" }}>
      <Select
        labelId="asset-sort-by"
        label="Sort by"
        defaultValue="Recent"
        id="asset-sort-select"
        sx={{
          width: "100%",
          borderRadius: "10px",
          border: "3px solid rgba(0,0,0,0.1)",
          padding: "0 10px 0 20px",
        }}
        value={sort}
        onChange={handleSortChange}
        className={style["sortList"]}
      >
        <MenuItem value="Recent">Sort by: Recently listed</MenuItem>
        <MenuItem value="Oldest">Sort by: Oldest listed</MenuItem>
        <MenuItem value="Highest Cost">Cost: Highest - Lowest</MenuItem>
        <MenuItem value="Lowest Cost">Cost: Lowest - Highest</MenuItem>
      </Select>
      <Box
        className="flex fc"
        sx={{
          padding: "0 10px",
          mt: {
            xs: "20px",
            md: "40px",
          },
        }}
      >
        <ListSubheader
          sx={{
            background: "none",
            padding: "0",
            margin: {
              xs: "0 -10px 0px -10px",
              sm: "0 -10px 10px -10px",
            },
            lineHeight: "20px",
            position: "static",
          }}
        >
          Price range
        </ListSubheader>
        <Slider
          getAriaLabel={() => "Price range"}
          min={0}
          step={1}
          max={100}
          valueLabelFormat={numFormatter}
          marks={followersMarks}
          scale={scale}
          value={priceRange}
          onChange={handlePriceRangeChange}
          onChangeCommitted={handlePriceRangeChangeCommitted}
          valueLabelDisplay="auto"
          getAriaValueText={valuetext}
          sx={{
            margin: {
              xs: "0",
              sm: "10px 0",
            },
          }}
        />
        <Box className="flex fj-sb" sx={{ paddingTop: "10px" }}>
          <Typography sx={{ display: "none" }}>
            Values: {JSON.stringify(scaleValues(priceRange))} USD
          </Typography>
          <Typography className={style["minValueField"]}>
            <span>{JSON.stringify(scaleValuesMin(priceRange))} USD</span>
          </Typography>
          <Typography className={style["maxValueField"]}>
            <span>{JSON.stringify(scaleValuesMax(priceRange))} USD</span>
          </Typography>
        </Box>
      </Box>
      <CollectionsFilter
        collections={collections?.filter(
          (collection) =>
            collectionAddresses?.includes(collection.contractAddress) &&
            collection.openListingCount > 0
        )}
        collection={collection}
        setCollection={setCollection}
        type="lend"
      />

      <Box
        className="flex fr ai-c"
        sx={{
          cursor: "pointer",
          margin: "20px 0 0 0",
          padding: "20px 0 0 0",
          borderTop: "1px solid rgba(0,0,0,0.1)",
        }}
        onClick={handleResetFilters}
      >
        <Icon sx={{ opacity: "0.4" }}>
          <CancelOutlinedIcon />
        </Icon>
        <Typography sx={{ opacity: "0.4", margin: "5px 0 0 15px" }}>
          Reset filter
        </Typography>
      </Box>
    </Box>
  );
};

export default RentAssetFilter;
