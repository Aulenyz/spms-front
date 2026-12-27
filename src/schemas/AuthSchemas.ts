import {object, ObjectSchema, ref, string} from "yup";
import {meetsPasswordRule, PASSWORD_RULE} from "./passwordPolicy.ts";
import {UserPasswordLogin} from "../domain/model/auth/Login.ts";
import {Messages} from "../domain/types/Messages.ts";
import {RecoverPassword, SendRecoverRequest} from "../domain/model/account/RecoverPassword.ts";

export const LoginSchema: ObjectSchema<UserPasswordLogin> = object().shape({
        username: string().required(Messages.RequiredField),
        password: string().required(Messages.RequiredField)
    }
)

export const RecoverSchema: ObjectSchema<RecoverPassword> = object().shape({
    token: string().required(Messages.RequiredField),
    password: string().required(Messages.RequiredField)
        .test("password-rule", PASSWORD_RULE, (value) => meetsPasswordRule(value ?? "")),
    repeated: string().required(Messages.RequiredField).oneOf([ref("password")], Messages.PasswordNotMatches),
    }
)

export const SendRecoverPasswordSchema: ObjectSchema<SendRecoverRequest> = object().shape({
        username: string().required(Messages.RequiredField),
    }
)