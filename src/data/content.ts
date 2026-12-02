export const person = {
  name: "Alexander Ni",
  subtitle: "MSc ETH Arch",
  email: "alexni_@me.com",
  linkedin: "https://www.linkedin.com/in/alexanderni/",
  cv: "", // TODO: add a link to the CV PDF (e.g. "/cv.pdf" in /public)
};

// Messages cycled by the round key on the contact tile.
export const greetings = ["Hi,\nI'm Alex", "I'm a\ndesigner", "Let's\nconnect"];

export const about = {
  about: [
    "Originally trained as an architect, I am interested in various areas of design and am currently working in the field of user experience. As an ever curious person I enjoy new challenges in an interdisciplinary environment, where I can receive valuable input from people with different backgrounds.",
    "Besides UX my skill set includes architectural design, product design, 3D modelling and manufacturing as well as rapid prototyping.",
  ],
  // Placeholder until the CV content is ready.
  cv: [
    "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.",
    "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia.",
  ],
};

// Shown on the overview e-paper until a project key is pressed.
export const overviewLoading = "Project preview loading...";

// Content for the number keys on the overview tile (mirrors Figma "flows" frames).
// `page` is the URL of the project's detail page (e.g. "/projects/house-x/").
// Leave it empty until the page exists — the details key stays inactive for that project.
// `image` is an optional preview picture in /public (360 × 296, shown at 2×); empty shows a placeholder.
const finnovaText =
  "As a UX designer in the joint venture between G+D Netcetera and Finnova, I shaped the next generation of Finnova’s retail banking platform. The new web application was built to be scalable and modular, serving the diverse needs of Finnova’s network of 100+ banks.";
const lorem =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.";

export const overview = [
  { key: "number-1", title: "Finnova Digital Banking", subtitle: "Type · Year", image: "/projects/finnova-digital-banking.png", page: "", text: [finnovaText] },
  { key: "number-2", title: "Finnova Digital Banking", subtitle: "Type · Year", image: "", page: "", text: [finnovaText] },
  { key: "number-3", title: "Project title", subtitle: "Type · Year", image: "", page: "", text: [lorem] },
];
