There is an issue in my app where i am seeing my own company name in the competitor analysis results.

i think we can massively simplify the process of rank extracting and competitor analysis extraction,

" Normalize list to include you: if a position is found and your project name isn’t already in the list, your project name is injected into the rankings array at the detected position."

 ok this is completley unneceessary as there is no way where this will trigger,

 i think we can do this to simplify our process,

 Scan runs -> DataforSEOcall made for each keyword for each engine -> results extracted via regex into a cleaned list -> openrouter call to detect company position -> we store them into convex -> when we wanna calculate competitor anaylsis -> we make 4 lists for each keyword across each engine -> in each list we remove the index at which our company was found in that keyword in tahht engine (this will make suure that our company name is not included in competitors list) -> we then aggregate all those lists together while maintianing and calculating their rankings + we dedupe similar results based on regex meaning that if lets say chatGPT gives out a competitor as Ahrefs and Claude gives it as  Ahrefs.com SEO service etc they get merged and have a combined ranking in the competitor anaylsis resutls -> we then show this aggregated list in a ranked fashion highest average first in the competitor analysis drawer, 

 I think this will massively simplify our process and improve reliability making sure that our own project never gets mixed with competitors.

Also we need to keep in mind this potential BUG:
 Also one thing to take into account is that lets say our project is at rank 3 so when we are calculating the aggregated  list of  competitors the entry at 4 should stay at number 4 even after we have removed our project from that list that  way we will make sure there is no confusion otherwise another compay would become ranked 3rd in that engine, i want you to make a plan and go ahead and implement this.