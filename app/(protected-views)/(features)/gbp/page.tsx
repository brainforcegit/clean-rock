"use client";

import AccountManagementHeader from "./components/AccountManagementHeader";
import ConnectedAccountsList from "./components/ConnectedAccountsList";
import useGbpLogic from "./logic/useGbpLogic";
import Locations from "./components/Locations";
import { SubscriptionBanner } from "@/components/ui/subscription-banner";



export default function ConnectedAccountsPage() {

  useGbpLogic();

  return (
    <>
      <SubscriptionBanner message="Get higher quality AI posts with custom CTAs & better keywords. Upgrade to Growth!" tab="growth"/>
      <div className="flex flex-col justify-start items-center w-full px-[5%] pt-10 pb-16">
        <AccountManagementHeader />

        <div className="w-full mt-6 flex flex-row gap-x-5">
          <div className="w-[35%] space-y-4">
            <ConnectedAccountsList />
          </div>
          <Locations />
        </div>
      </div>
    </>
  );
}               