import {yupResolver} from '@hookform/resolvers/yup';
import {useForm} from 'react-hook-form';
import {AuthContextValue, useAuthContext} from '../../contexts/AuthContext.tsx';
import {UseForm} from '../../domain/types/steoreotype.ts';
import {UserPasswordLogin} from '../../domain/model/auth/Login.ts';
import {LoginSchema} from '../../schemas/AuthSchemas.ts';
import {Input} from '../../components/io/Input.tsx';
import {Form} from "../../components/io/Form.tsx";
import {Link} from "react-router-dom";
import {Button} from "../../components/ui/Button.tsx";
import {Icon} from "../../components/ui/Icon.tsx";
import {ErrorMessage} from "../../components/io/output/ErrorMessage.tsx";

export const LoginForm = () => {

    const {authenticate, message, loading}: AuthContextValue = useAuthContext();
    const {register, handleSubmit, formState: {errors}}: UseForm<UserPasswordLogin> = useForm<UserPasswordLogin>({
        resolver: yupResolver(LoginSchema),
        reValidateMode: 'onChange'
    });

    return (
        <Form
            className="auth-minimal-form"
            name="Login Form"
            submit={handleSubmit(authenticate)}
        >
            <div className="flex flex-col">
                <Input
                    label="Usuario / Documento"
                    type="text"
                    {...register("username")}
                    error={errors.username?.message}
                />
            </div>

            {/* Campo: Contraseña */}
            <div className="flex flex-col">
                <Input
                    label="Contraseña"
                    type="password"
                    {...register("password")}
                    error={errors.password?.message}
                />
            </div>

            <Button type="submit" size="lg" loading={loading} className="w-full">
                Iniciar sesión
            </Button>

            <Link to="/auth/send-recover"
                  className="mt-1 flex items-center justify-center gap-2 rounded-ds-sm text-sm font-medium text-accent-deep transition-colors duration-fast hover:underline">
                <Icon name="fa-unlock-alt"/>
                Recuperar contraseña
            </Link>

            <ErrorMessage message={message}/>
        </Form>
    );
};
