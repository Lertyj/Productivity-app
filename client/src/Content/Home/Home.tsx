import React from "react";
import style from "./Home.module.css";
import Header from "./Components/Header/Header";
import BoardList from "../../Components/Board/BoardList/BoardList";

function Home() {
  return (
    <div className={style.wrapper}>
      <BoardList />
    </div>
  );
}

export default Home;
