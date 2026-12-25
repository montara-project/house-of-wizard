import CheckboxField from '@house-of-wizard/shared/components/block/form/checkbox-field'
import ComboboxField from '@house-of-wizard/shared/components/block/form/combobox-field'
import DatePickerField from '@house-of-wizard/shared/components/block/form/date-picker-field'
import DateRangePickerField from '@house-of-wizard/shared/components/block/form/date-range-picker-field'
import GalleryUploadField from '@house-of-wizard/shared/components/block/form/gallery-upload-field'
import NumberField from '@house-of-wizard/shared/components/block/form/number-field'
import PasswordField from '@house-of-wizard/shared/components/block/form/password-field'
import RatingField from '@house-of-wizard/shared/components/block/form/rating-field'
import RichTextEditorField from '@house-of-wizard/shared/components/block/form/rich-text-editor-field'
import SelectField from '@house-of-wizard/shared/components/block/form/select-field'
import SelectGroupField from '@house-of-wizard/shared/components/block/form/select-group-field'
import SliderField from '@house-of-wizard/shared/components/block/form/slider-field'
import SubmitButton from '@house-of-wizard/shared/components/block/form/submit'
import SwitchField from '@house-of-wizard/shared/components/block/form/switch-field'
import TextField from '@house-of-wizard/shared/components/block/form/text-field'
import TextareaField from '@house-of-wizard/shared/components/block/form/textarea-field'
import { fieldContext, formContext } from '@house-of-wizard/shared/hooks/form-context'
import { createFormHook } from '@tanstack/react-form'

export const { useAppForm } = createFormHook({
  fieldComponents: {
    TextField,
    PasswordField,
    NumberField,
    SelectField,
    CheckboxField,
    ComboboxField,
    DatePickerField,
    DateRangePickerField,
    GalleryUploadField,
    RatingField,
    RichTextEditorField,
    SelectGroupField,
    SliderField,
    SwitchField,
    TextareaField,
  },
  formComponents: {
    SubmitButton,
  },
  fieldContext,
  formContext,
})
