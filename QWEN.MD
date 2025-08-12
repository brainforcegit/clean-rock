## VERY VERY IMPORTANT


## 🧱 Code Structure & Modularity
We are using Next.js (w/ app router) so we will use Next.js best practices.

1. Try to use inline tailwind css styling for customizations don't use JSX styling.

2. Try to reuse components and try to keep styling consistent, my app has black bg w a terminal style UI so keep contrast and design of UI elements and design accordingly.

3. Keep Logic and UI Seperate:
    a. Use logic folder to create custom react hooks to seperate functionality from UI

    b. Use components folder inside a route folder to store custom components relevant to that route

    c. Use store folder to store global zustand states and create relevant states in seperate files inside that route, for example historyStore.tsx and commandStore.tsx etc.

    d. Child components must never call parent state via prop drilling unless absolutely necessary or if way too overkill to create sepearte zustand store for it. Child components in most cases should be using data from the zustand global state directly. 

    e. React hooks should mainly return only functions and be used to trigger useEffect() hooks etc. They should not be used as a way to serve data via global state.


4. Use a file called interfaces.tsx in app/interfaces.tsx which will be used to manage and maintain all types across my project and all major interfaces will be imported from this file and kept here. This file will be the single source of truth for all data shapes and entities in my project meaning high level data flow like Command, Message, Suggestion etc. It should not have shit like Prop Types, Component Props etc.

5. Try to reuse types and components to keep DRY principles intact and don't create duplicate types or components or highly similar types or components.

Never create a file longer than 500 lines of code. If a file approaches this limit, break it down and names files (component, hooks, stores, utils, etc) according to their function.


## Development Practices
1. When installing an npm package user sudo npm install <package-name> --force 
2. Don't call npm run build unecessarily, you can use type checking commands to figure out any typescript errors.
3. You should never run npm run dev yourself, to test functionality etc, i will test that for you, You should also never open the browser to test it, i will test it manually myself.
4. Readme.MD documentation approach: Basically we will extensively use Readme.MD files across my project to keep track of everything that happens or changes so anyone can come back later and know exactly whats going on in each feature. Bascically there will be a global readme.md file at project root which should contain what the project does on a high level and whenever user starts a task or gives you some instruction read that first and see what the app is about, Then inside every route in my next js app, we will have another Readme.md file which will be specific to that route, for example, app/route/readme.md etc which will have documentation of whats happening inside that feature / route with explanation of its hooks / data flow / functionality etc. When a user asks you to work on a feature you should read that feature's readme.md first and then after you've made a big change or a breakng cahnge in functionality/data flow you should modify that feature's readme.md to document what you did.