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

// Placeholder content for the number keys on the overview tile.
// `page` is the URL of the project's detail page (e.g. "/projects/house-x/").
// Leave it empty until the page exists — the details key stays inactive for that project.
// `image` is an optional preview picture (e.g. "/projects/house-x.jpg" in /public); empty shows a placeholder.
export const overview = [1, 2, 3].map((n) => ({
  key: `number-${n}`,
  title: `Project ${n}`,
  subtitle: "Type · Year",
  image: "",
  page: "",
  text: [
    `Placeholder for project ${n}. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.`,
  ],
}));
