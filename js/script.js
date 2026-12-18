// =========================================================
// STUDENT TASK MANAGER
// Plain JavaScript. Read it from top to bottom.
// =========================================================

// ---------------------------------------------------------
// 1. GET THE ELEMENTS WE NEED FROM THE PAGE
// ---------------------------------------------------------

// Top bar
const dashboardButton = document.getElementById("dashboardButton");
const allTasksButton = document.getElementById("allTasksButton");
const addTaskButton = document.getElementById("addTaskButton");

// The two pages (views)
const dashboardView = document.getElementById("dashboardView");
const tasksView = document.getElementById("tasksView");

// Dashboard
const totalCount = document.getElementById("totalCount");
const pendingCount = document.getElementById("pendingCount");
const completedCount = document.getElementById("completedCount");
const overdueCount = document.getElementById("overdueCount");
const recentList = document.getElementById("recentList");
const sampleButton = document.getElementById("sampleButton");

// All tasks page
const categoryButtons = document.querySelectorAll(".category-btn");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const priorityFilter = document.getElementById("priorityFilter");
const resultCount = document.getElementById("resultCount");
const taskList = document.getElementById("taskList");

// Add and edit form
const taskDialog = document.getElementById("taskDialog");
const taskForm = document.getElementById("taskForm");
const formHeading = document.getElementById("formHeading");
const titleInput = document.getElementById("titleInput");
const descriptionInput = document.getElementById("descriptionInput");
const courseInput = document.getElementById("courseInput");
const categoryInput = document.getElementById("categoryInput");
const dueDateInput = document.getElementById("dueDateInput");
const priorityInput = document.getElementById("priorityInput");
const titleError = document.getElementById("titleError");
const courseError = document.getElementById("courseError");
const dueDateError = document.getElementById("dueDateError");
const saveButton = document.getElementById("saveButton");
const cancelFormButton = document.getElementById("cancelFormButton");

// Delete confirmation
const deleteDialog = document.getElementById("deleteDialog");
const deleteTaskName = document.getElementById("deleteTaskName");
const cancelDeleteButton = document.getElementById("cancelDeleteButton");
const confirmDeleteButton = document.getElementById("confirmDeleteButton");

// Pop up message
const message = document.getElementById("message");

// ---------------------------------------------------------
// 2. THE DATA
// All tasks are stored in one array. Each task is an object like:
// {
//   id: "task-1734550000000",
//   title: "Statistics midterm",
//   description: "Covers chapters 1 to 4",
//   course: "Statistics",
//   category: "examinations",
//   dueDate: "2026-12-24",
//   priority: "high",
//   completed: false,
//   createdAt: 1734550000000
// }
// ---------------------------------------------------------

let tasks = [];

let editingTaskId = null; // the id of the task being edited (null means we are adding)
let deletingTaskId = null; // the id of the task waiting to be deleted
let currentCategory = "all"; // which category button is selected

// Nicer names to show on screen
const categoryNames = {
  assignments: "Assignments",
  projects: "Projects",
  examinations: "Examinations",
  personal: "Personal activities",
};

const priorityNames = {
  low: "Low priority",
  medium: "Medium priority",
  high: "High priority",
};

// ---------------------------------------------------------
// 3. LOCAL STORAGE (so tasks are still there after a refresh)
// Local storage can only hold text, so we turn the array into
// text with JSON.stringify and back into an array with JSON.parse.
// ---------------------------------------------------------

function saveTasks() {
  localStorage.setItem("studentTasks", JSON.stringify(tasks));
}

function loadTasks() {
  const savedText = localStorage.getItem("studentTasks");

  if (savedText === null) {
    tasks = []; // nothing saved yet
    return;
  }

  // try/catch stops the app from crashing if the saved text is broken
  try {
    tasks = JSON.parse(savedText);
  } catch (error) {
    tasks = [];
  }
}

// ---------------------------------------------------------
// 4. DATE HELPERS
// Dates are kept as text like "2026-12-24". Text in this format
// can be compared with < and >, and the earlier date is smaller.
// ---------------------------------------------------------

// Returns the date a number of days from today, for example
// dateInDays(0) is today and dateInDays(1) is tomorrow
function dateInDays(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0"); // months start at 0
  const day = String(date.getDate()).padStart(2, "0");

  return year + "-" + month + "-" + day;
}

// Turns "2026-12-24" into "Thu, 24 Dec 2026"
function formatDate(dateText) {
  const date = new Date(dateText + "T00:00:00");
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// A task is overdue when it is not completed and its due date has passed
function isOverdue(task) {
  return task.completed === false && task.dueDate < dateInDays(0);
}

// ---------------------------------------------------------
// 5. ADD, EDIT, COMPLETE AND DELETE
// After every change we call refresh(), which saves the tasks
// and draws the page again.
// ---------------------------------------------------------

function addTask(title, description, course, category, dueDate, priority) {
  const newTask = {
    id: "task-" + Date.now(),
    title: title,
    description: description,
    course: course,
    category: category,
    dueDate: dueDate,
    priority: priority,
    completed: false,
    createdAt: Date.now(),
  };

  tasks.push(newTask);
  refresh();
}

function updateTask(
  id,
  title,
  description,
  course,
  category,
  dueDate,
  priority,
) {
  const task = findTask(id);

  task.title = title;
  task.description = description;
  task.course = course;
  task.category = category;
  task.dueDate = dueDate;
  task.priority = priority;

  refresh();
}

function toggleCompleted(id) {
  const task = findTask(id);
  task.completed = !task.completed; // true becomes false, false becomes true
  refresh();

  if (task.completed) {
    showMessage("Task completed");
  } else {
    showMessage("Task moved back to pending");
  }
}

function deleteTask(id) {
  // Keep every task except the one with this id
  tasks = tasks.filter(function (task) {
    return task.id !== id;
  });
  refresh();
}

// Finds one task in the array by its id
function findTask(id) {
  return tasks.find(function (task) {
    return task.id === id;
  });
}

// ---------------------------------------------------------
// 6. DRAWING THE PAGE (the DOM)
// ---------------------------------------------------------

function refresh() {
  saveTasks();
  showDashboard();
  showTaskList();
}

// A. The dashboard: four numbers and the five newest tasks
function showDashboard() {
  let pending = 0;
  let completed = 0;
  let overdue = 0;

  for (const task of tasks) {
    if (task.completed) {
      completed = completed + 1;
    } else {
      pending = pending + 1;
    }
    if (isOverdue(task)) {
      overdue = overdue + 1;
    }
  }

  totalCount.textContent = tasks.length;
  pendingCount.textContent = pending;
  completedCount.textContent = completed;
  overdueCount.textContent = overdue;

  // Newest first: copy the array, sort it by createdAt, keep the first 5
  const newestTasks = tasks.slice().sort(function (a, b) {
    return b.createdAt - a.createdAt;
  });
  const recentTasks = newestTasks.slice(0, 5);

  recentList.innerHTML = ""; // remove the old list

  if (recentTasks.length === 0) {
    recentList.appendChild(
      createEmptyMessage(
        "No tasks yet. Click Add task to create your first one.",
      ),
    );
  }
  for (const task of recentTasks) {
    recentList.appendChild(createTaskItem(task));
  }

  // Only show the sample button while there are no tasks
  sampleButton.hidden = tasks.length > 0;
}

// C. The full list, after the category, search and filters are applied
function showTaskList() {
  // Sort by due date, nearest first
  const sortedTasks = tasks.slice().sort(function (a, b) {
    if (a.dueDate < b.dueDate) return -1;
    if (a.dueDate > b.dueDate) return 1;
    return 0;
  });

  taskList.innerHTML = "";
  let shown = 0;

  for (const task of sortedTasks) {
    if (matchesFilters(task)) {
      taskList.appendChild(createTaskItem(task));
      shown = shown + 1;
    }
  }

  if (shown === 0) {
    taskList.appendChild(
      createEmptyMessage("No tasks match. Try another search or filter."),
    );
  }

  resultCount.textContent =
    "Showing " + shown + " of " + tasks.length + " tasks";
}

// Returns true if a task should be shown in the full list
function matchesFilters(task) {
  // Category buttons
  if (currentCategory !== "all" && task.category !== currentCategory) {
    return false;
  }

  // Priority filter
  if (
    priorityFilter.value !== "all" &&
    task.priority !== priorityFilter.value
  ) {
    return false;
  }

  // Status filter
  if (statusFilter.value === "pending" && task.completed === true) {
    return false;
  }
  if (statusFilter.value === "completed" && task.completed === false) {
    return false;
  }
  if (statusFilter.value === "overdue" && isOverdue(task) === false) {
    return false;
  }

  // Search box: look in the title, description and course
  const searchText = searchInput.value.trim().toLowerCase();
  const taskText = (
    task.title +
    " " +
    task.description +
    " " +
    task.course
  ).toLowerCase();
  if (taskText.includes(searchText) === false) {
    return false;
  }

  return true;
}

// Builds the HTML for one task:
// <li class="task cat-projects">
//   <input type="checkbox">
//   <div class="task-body"> title, description, details </div>
//   <div class="task-buttons"> Edit  Delete </div>
// </li>
function createTaskItem(task) {
  const item = document.createElement("li");
  item.className = "task cat-" + task.category;
  if (task.completed) {
    item.classList.add("completed");
  }
  if (isOverdue(task)) {
    item.classList.add("overdue");
  }

  // Checkbox to mark the task as completed
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "task-checkbox";
  checkbox.checked = task.completed;
  checkbox.setAttribute("aria-label", "Completed: " + task.title);
  checkbox.addEventListener("change", function () {
    toggleCompleted(task.id);
  });

  // Title and description
  // We use textContent (not innerHTML) so whatever the user typed
  // is shown as plain text and can never run as code
  const body = document.createElement("div");
  body.className = "task-body";

  const title = document.createElement("h3");
  title.className = "task-title";
  title.textContent = task.title;
  body.appendChild(title);

  if (task.description !== "") {
    const description = document.createElement("p");
    description.className = "task-description";
    description.textContent = task.description;
    body.appendChild(description);
  }

  // Details line: due date, course, category, priority
  const details = document.createElement("p");
  details.className = "task-details";
  details.appendChild(createSpan("task-due", getDueText(task)));
  details.appendChild(createSpan("", task.course));
  details.appendChild(
    createSpan("task-category", categoryNames[task.category]),
  );
  details.appendChild(
    createSpan("priority-" + task.priority, priorityNames[task.priority]),
  );
  body.appendChild(details);

  // Edit and Delete buttons
  const buttons = document.createElement("div");
  buttons.className = "task-buttons";

  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.className = "link-btn";
  editButton.textContent = "Edit";
  editButton.addEventListener("click", function () {
    openEditForm(task);
  });

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "link-btn delete-btn";
  deleteButton.textContent = "Delete";
  deleteButton.addEventListener("click", function () {
    openDeleteDialog(task);
  });

  buttons.appendChild(editButton);
  buttons.appendChild(deleteButton);

  item.appendChild(checkbox);
  item.appendChild(body);
  item.appendChild(buttons);
  return item;
}

function createSpan(className, text) {
  const span = document.createElement("span");
  span.className = className;
  span.textContent = text;
  return span;
}

function createEmptyMessage(text) {
  const item = document.createElement("li");
  item.className = "empty";
  item.textContent = text;
  return item;
}

function getDueText(task) {
  if (task.completed) {
    return "Was due " + formatDate(task.dueDate);
  }
  if (isOverdue(task)) {
    return "Overdue since " + formatDate(task.dueDate);
  }
  if (task.dueDate === dateInDays(0)) {
    return "Due today";
  }
  if (task.dueDate === dateInDays(1)) {
    return "Due tomorrow";
  }
  return "Due " + formatDate(task.dueDate);
}

// Shows a short message at the bottom of the screen for 2.5 seconds
let messageTimer = null;
function showMessage(text) {
  message.textContent = text;
  message.classList.add("visible");
  clearTimeout(messageTimer);
  messageTimer = setTimeout(function () {
    message.classList.remove("visible");
  }, 2500);
}

// ---------------------------------------------------------
// 7. SWITCHING BETWEEN THE DASHBOARD AND ALL TASKS
// ---------------------------------------------------------

function showDashboardView() {
  dashboardView.hidden = false;
  tasksView.hidden = true;
  dashboardButton.classList.add("active");
  allTasksButton.classList.remove("active");
}

function showTasksView() {
  dashboardView.hidden = true;
  tasksView.hidden = false;
  dashboardButton.classList.remove("active");
  allTasksButton.classList.add("active");
}

// D. Category buttons
function selectCategory(category, clickedButton) {
  currentCategory = category;

  // Highlight only the button that was clicked
  for (const button of categoryButtons) {
    button.classList.remove("active");
  }
  clickedButton.classList.add("active");

  showTaskList();
}

// ---------------------------------------------------------
// 8. THE ADD AND EDIT FORM
// The same form is used for both. editingTaskId tells us which.
// ---------------------------------------------------------

function openAddForm() {
  editingTaskId = null;
  taskForm.reset();
  clearErrors();
  formHeading.textContent = "Add task";
  saveButton.textContent = "Add task";
  taskDialog.showModal();
}

function openEditForm(task) {
  editingTaskId = task.id;
  clearErrors();

  // Put the task's current values into the form
  titleInput.value = task.title;
  descriptionInput.value = task.description;
  courseInput.value = task.course;
  categoryInput.value = task.category;
  dueDateInput.value = task.dueDate;
  priorityInput.value = task.priority;

  formHeading.textContent = "Edit task";
  saveButton.textContent = "Save changes";
  taskDialog.showModal();
}

function clearErrors() {
  titleError.textContent = "";
  courseError.textContent = "";
  dueDateError.textContent = "";
}

function handleFormSubmit(event) {
  event.preventDefault(); // stop the browser from reloading the page

  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim();
  const course = courseInput.value.trim();
  const category = categoryInput.value;
  const dueDate = dueDateInput.value;
  const priority = priorityInput.value;

  // Check the required fields
  clearErrors();
  let isValid = true;

  if (title === "") {
    titleError.textContent = "Enter a task title.";
    isValid = false;
  }
  if (course === "") {
    courseError.textContent = "Enter a course or subject.";
    isValid = false;
  }
  if (dueDate === "") {
    dueDateError.textContent = "Choose a due date.";
    isValid = false;
  }

  if (isValid === false) {
    return; // stop here and let the user fix the form
  }

  if (editingTaskId === null) {
    addTask(title, description, course, category, dueDate, priority);
    showMessage("Task added");
  } else {
    updateTask(
      editingTaskId,
      title,
      description,
      course,
      category,
      dueDate,
      priority,
    );
    showMessage("Changes saved");
  }

  taskDialog.close();
}

// ---------------------------------------------------------
// 9. DELETE CONFIRMATION
// ---------------------------------------------------------

function openDeleteDialog(task) {
  deletingTaskId = task.id;
  deleteTaskName.textContent = task.title;
  deleteDialog.showModal();
}

function confirmDelete() {
  deleteTask(deletingTaskId);
  deleteDialog.close();
  showMessage("Task deleted");
}

// ---------------------------------------------------------
// 10. SAMPLE TASKS (handy for a demo)
// ---------------------------------------------------------

function addSampleTasks() {
  const samples = [
    {
      title: "Read chapter 4 on sorting algorithms",
      description: "Make notes on merge sort and quick sort.",
      course: "Data Structures",
      category: "assignments",
      dueDate: dateInDays(-2),
      priority: "high",
      completed: false,
    },
    {
      title: "Submit database design report",
      description: "Include the ER diagram.",
      course: "Database Systems",
      category: "assignments",
      dueDate: dateInDays(1),
      priority: "high",
      completed: false,
    },
    {
      title: "Build the group website prototype",
      description: "Home page and contact page first.",
      course: "Web Development",
      category: "projects",
      dueDate: dateInDays(5),
      priority: "medium",
      completed: false,
    },
    {
      title: "Statistics midterm",
      description: "Covers probability and hypothesis testing.",
      course: "Statistics",
      category: "examinations",
      dueDate: dateInDays(8),
      priority: "high",
      completed: false,
    },
    {
      title: "Renew library card",
      description: "",
      course: "Campus life",
      category: "personal",
      dueDate: dateInDays(3),
      priority: "low",
      completed: false,
    },
    {
      title: "Choose a project topic",
      description: "Agree on it with the group.",
      course: "Web Development",
      category: "projects",
      dueDate: dateInDays(-4),
      priority: "medium",
      completed: true,
    },
  ];

  for (let i = 0; i < samples.length; i++) {
    const sample = samples[i];
    sample.id = "task-" + Date.now() + "-" + i; // add i so every id is different
    sample.createdAt = Date.now() + i;
    tasks.push(sample);
  }

  refresh();
  showMessage("Sample tasks added");
}

// ---------------------------------------------------------
// 11. CONNECT THE BUTTONS AND INPUTS (event listeners)
// ---------------------------------------------------------

dashboardButton.addEventListener("click", showDashboardView);
allTasksButton.addEventListener("click", showTasksView);
addTaskButton.addEventListener("click", openAddForm);

taskForm.addEventListener("submit", handleFormSubmit);
cancelFormButton.addEventListener("click", function () {
  taskDialog.close();
});

cancelDeleteButton.addEventListener("click", function () {
  deleteDialog.close();
});
confirmDeleteButton.addEventListener("click", confirmDelete);

// The list updates while the user types or picks a filter
searchInput.addEventListener("input", showTaskList);
statusFilter.addEventListener("change", showTaskList);
priorityFilter.addEventListener("change", showTaskList);

// One listener for each category button
document.getElementById("categoryAll").addEventListener("click", function () {
  selectCategory("all", this);
});
document
  .getElementById("categoryAssignments")
  .addEventListener("click", function () {
    selectCategory("assignments", this);
  });
document
  .getElementById("categoryProjects")
  .addEventListener("click", function () {
    selectCategory("projects", this);
  });
document
  .getElementById("categoryExaminations")
  .addEventListener("click", function () {
    selectCategory("examinations", this);
  });
document
  .getElementById("categoryPersonal")
  .addEventListener("click", function () {
    selectCategory("personal", this);
  });

// ---------------------------------------------------------
// 12. START THE APP
// ---------------------------------------------------------

loadTasks();
showDashboard();
showTaskList();
