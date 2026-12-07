# AftaClass Frontend

AftaClass is a Vue-based course catalog and booking interface. It displays lessons, supports searching and filtering, lets visitors build a multi-seat cart, and submits orders to the backend.

## Live site

Visit the [AftaClass frontend](https://ukoha59.github.io/coursework_frontend/).
frontend_repo : https://github.com/ukoha59/coursework_frontend.git

## Run locally

The frontend is static and does not need a separate build or package installation. Open `index.html` from the `frontend` folder using VS Code Live Server, or serve the folder with another static web server.

The frontend currently sends API requests to `https://course-work-backend.onrender.com/api`, configured in `index.js`. For local preview, the backend allows cross-origin requests from browser clients. See the [backend README](../backend/README.md) for backend setup and API details.

## Cart and checkout

The cart is held in browser memory and will be cleared if the page is refreshed. Seat counts decrease in the current page as seats are added to the cart. The order and updated availability are sent to the backend when checkout is completed.

## AI assistance

AI assistance was used to help build selected frontend components and to perform code checks and review for the backend. The project maintainer remains responsible for reviewing and validating the final code.
