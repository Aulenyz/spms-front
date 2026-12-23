import {InfoList} from "../../components/ui/detail/InfoList.tsx";
import {identificationItems, locationItems, SchoolProfileValues} from "./schoolProfileModel.ts";

export const SchoolProfileInfo = ({values, shifts}: {values: SchoolProfileValues; shifts: string}) => (
    <div className="space-y-5">
        <InfoList items={identificationItems(values)}/>
        <InfoList items={locationItems(values, shifts)}/>
    </div>
);
