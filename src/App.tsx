import React from "react";
import "./App.css";
import "./styles/ui.css";
import { Home } from "./Components/Home";
import { ExpensesTable } from "./Components/ExpensesTable";
import { ExpenseEdit } from "./Components/ExpenseEdit";

import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./Session/AuthContext";
import Login from "./Session/Login";
import RequireAuth from "./Session/RequireAuth";
import { installAuthInterceptors } from "./Session/authInterceptor";
import { CategoryEdit } from "./Components/CategoryEdit";
import { CategoriesTable } from "./Components/CategoriesTable";
import { BagEdit } from "./Components/BagEdit";
import { BagsTable } from "./Components/BagsTable";
import { TagExpensesTable } from "./Components/TagExpensesTable";

import "@fontsource/roboto/300.css";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";

installAuthInterceptors();

function App() {
  return (
    <div className="App">
      <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en">
        <BrowserRouter>
          <AuthProvider>
            <Routes>
              <Route path="/Login" element={<Login />} />
              <Route element={<RequireAuth />}>
                <Route path="/" element={<Home />} />
                <Route path="/Home" element={<Home />} />
                <Route path="/Expenses" element={<ExpensesTable />} />
                <Route path="/ExpenseAdd" element={<ExpenseEdit />} />
                <Route path="/ExpenseEdit/:expenseId" element={<ExpenseEdit />} />
                <Route path="/BagAdd" element={<BagEdit />} />
                <Route path="/BagEdit/:bagId" element={<BagEdit />} />
                <Route path="/BagsTable" element={<BagsTable />} />
                <Route path="/CategoryEdit/:categoryId?/:backUrl?/:urlParam?" element={<CategoryEdit />} />
                <Route path="/CategoriesTable" element={<CategoriesTable />} />
                <Route path="/TagExpensesTable" element={<TagExpensesTable />} />
              </Route>
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </LocalizationProvider>
    </div>
  );
}

export default App;
