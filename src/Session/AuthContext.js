import {createContext, useEffect,useContext, useState} from 'react'
import {auth} from './firebase'
import {report} from './activity'
import { useNavigate } from "react-router-dom";



const AuthContext=createContext({
    user:null
})

export function AuthProvider({children}){
    const [user,setUser]=useState(null)
    let navigate = useNavigate();
  
    console.log("AuthContext,mainfunctin,user:",user)
    useEffect(() => {
        console.log("AuthContext,useEffect,onIdTokenChanged")
        if (user==null)
        {
            console.log("AuthContext,mainFunction,user,null")
            // navigate("/Login");
        }
        //Adds an observer for changes to the signed-in user's ID token, which includes sign-in, sign-out, and token refresh events.
        return auth.onIdTokenChanged(async (user) => {
            if (!user) {
                console.log("AuthContext, missing user")
                setUser(null)
            }   
            else {
                const token = await user.getIdToken();
                
                setUser(user);
                //localStorage.setItem("AuthContxt, token", token);
                //localStorage.setItem("AuthContxt, RefreshToken", user.refreshToken);
               console.log("After getIdToken, onIdTokenChanged method invoked and token in the localstorage updated", token);
                report({ level: 'success', text: 'Auth token updated' })
            }
        })
    }, []);

    
    useEffect(() => {
        const minutes=4;
        const interval=minutes * 60 * 10000;
        console.log("Authcontxt,useEffect,setInterval")
        const handle = setInterval(async () => {
            const user = auth.currentUser;
            if (user) {
              //  console.log("Auth Context, setInterval invoked, getIdToken o user performed");
                report({ level: 'pending', text: 'Refreshing auth token…' })
                //true - force refresh
                await user.getIdToken(true);
                //console.log(user);
            }
        }, interval);
        return () => clearInterval(handle);
    }, [])

    return (
        <AuthContext.Provider value={{ user }}>{children}</AuthContext.Provider>
    )    
}


export const useAuth = () => {
    return useContext(AuthContext);
}