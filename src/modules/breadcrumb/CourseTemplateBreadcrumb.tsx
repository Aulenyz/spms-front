import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";

export const CourseTemplateBreadcrumb = ({onCreate}: {onCreate: () => void}) => {
    const {hasAuthority} = useAuthContext();

    if (!hasAuthority(AuthorityKey.COURSE_TEMPLATE_CREATE)) return null;

    return (
        <div className="flex justify-end">
            <button onClick={onCreate} className="btn btn-sm btn-primary" type="button">
                <i className="fa fa-plus me-1"/>
                Nuevo curso base
            </button>
        </div>
    );
};
