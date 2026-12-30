import { createServerStore } from "../store/serverStore";
import { renderBoard, watchBoard } from "./boardView";
import "../ui/board.css";

const root = document.getElementById("board");
if (!root) throw new Error("board root missing");

const store = createServerStore("");
watchBoard({
  load: () => store.top("today", 10),
  render: (entries) => renderBoard(root, entries),
});
