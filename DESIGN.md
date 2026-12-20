# Design

First why a feature matters, then how to test it.

- **Look:** sillytavern.app and the documentation. Near-black ground `#151515`, raised areas `#242425`, off-white text `#dcdcd2`, orange links `#f2a324`, Noto Sans, Font Awesome solid.
- **Order:** who it is useful for, what is new next to the pictures, then the test steps next to the questions.
- **What is new:** a list next to the gallery. A click on an entry shows its picture, and the entry of the current picture is raised.
- **Steps:** they hang on the red line of the logo. A round end is a step, and it fills up when the step is marked. Red is used for nothing else, except the list markers of the questions.
- **Pictures:** one gallery next to what is new.
- **Tags:** colored chips, as in the extension library. They say what a feature touches and filter the list.
- **Features in staging:** the same sheet, folded.
- **Motion:** the gallery slides, and marks fade in. Nothing moves on its own, and nothing moves with reduced motion.

All values are at the top of [`site/style.css`](site/style.css).
