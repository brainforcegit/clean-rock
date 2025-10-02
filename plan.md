Problems:
There are currently a few flaws in our reddit-boost tab and system:
1. for commnets, we don't get visbility of rank changing for the comment, lets say after we've boosted via upvotes
2. for commnets, both thread level and commnet replies, we don't hahve visbility into its status after the initial ok "published", reply back from crowdreply, for example lets say it gets deleted after a day we don't know about it

-----

Here's a proposed solution, tell me suggestions to improve it:

1. We make premium/standard network request to post commnet.
2. WE wait untill the networks give us the OK signal to verify that the comment was posted successfully.
3. We Build a cron function that runs every 15 minutes, and independantly verifies if the comment was posted successfully or not using the reddit API for all reddit posts that networks have marked as publsihed, if not found in the reddit thread data (w/All commnets) we mark as "Removed"
4. Once a commnet reply (thread reply level or comment reply level) gets marked as removed in RedditThreadGrid Ui list we show Removed badge in red for all of these commnets and also in view all commnets modal aswell, and we also give users a button next to it which says submit another comment (this basicalyl resets the flow to the draft ready state by generating another ai reply and storingthat so user can publish again)
5. When our verifier runs and shows that the comment is published, we also store its rank in the commnets list and store it in relevant convex tables so we can show it to the user independantly of Netwokr Service,i.e Buyupvotes and CrowdReply and make sure our UI never relies on the data from crowdreply service for the rank.
6. This allows us to enable realtime-data status tracking and also offer rank tracking for the BuyUpvotes service aswell so we should probably remove the limited tracking badge.
