import React, { useEffect, useState } from "react";
import { Formik, Form, useField } from "formik";
import * as Yup from "yup";
import { toast } from "react-toastify";
import api from "../../services/apiClient";
import "./AddInventory.css";
import TextInput from "../../components/Form/TextInput.jsx";
import CurrencyInput from "../../components/Form/CurrencyInput.jsx";
import ImagePicker from "../../components/Form/ImagePicker.jsx";
import FormRow from "../../components/Form/FormRow.jsx";
import { FormActions } from "../../components/Form/FormActions.jsx";
import FieldWrapper from "../../components/Form/FieldWrapper.jsx";
import { currencyRegex } from "../../utils/validation.js";

export async function checkItemCodeAvailable(code) {
  if (!code) return true;

  try {
    const res = await api.get(`/inventory/check-code`, { code });
    return !!res.data?.available;
  } catch (err) {
    if (err?.response?.status === 401 || err?.response?.status === 403) {
      toast.error("Not authorized to check item code. Please log in as admin.");
    }
    return true;
  }
}

export const InventorySchema = Yup.object({
  itemCode: Yup.string()
    .required("Item code is required")
    .matches(/^\d{5}$/, "Item code must be exactly 5 digits (e.g., 00001)"),
  name: Yup.string().trim().min(2).max(100).required("Name is required"),
  category: Yup.string().trim().min(2).max(50).required("Category is required"),
  wsPrice: Yup.string().required().matches(currencyRegex),
  rtPrice: Yup.string().required().matches(currencyRegex),
  costPrice: Yup.string().required().matches(currencyRegex),
  stockQuantity: Yup.number()
    .typeError("Enter a valid number")
    .integer("Must be an integer")
    .min(0)
    .required("Stock is required"),
  description: Yup.string().trim().max(500),
  vendorId: Yup.string().required("Vendor is required"),
}).test(
  "price-logic",
  "Retail should be ≥ wholesale and wholesale ≥ cost",
  (values) => {
    const ws = Number(values.wsPrice);
    const rt = Number(values.rtPrice);
    const cost = Number(values.costPrice);
    if (Number.isNaN(ws) || Number.isNaN(rt) || Number.isNaN(cost)) return true;
    return rt >= ws && ws >= cost;
  }
);

function TextAreaInput({ name, label, ...props }) {
  const [field] = useField(name);
  return (
    <FieldWrapper name={name} label={label}>
      <textarea id={name} className="input" rows={3} {...field} {...props} />
    </FieldWrapper>
  );
}

function SelectField({ name, label, children, ...props }) {
  const [field, meta] = useField(name);
  const hasError = meta.touched && meta.error;
  return (
    <FieldWrapper name={name} label={label}>
      <select
        id={name}
        className={`input ${hasError ? "error" : ""}`}
        {...field}
        {...props}
      >
        {children}
      </select>
    </FieldWrapper>
  );
}

export default function InventoryForm({
  initialValues,
  onSubmit,
  submitLabel = "Save Item",
  enableReinitialize = false,
  validateOnChange = false,
  token,
  existingImage = null,
}) {
  const [vendors, setVendors] = useState([]);
  const [vendorsLoading, setVendorsLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    const loadVendors = async () => {
      try {
        setVendorsLoading(true);
        const res = await api.get(`/vendors`);
        const data = res.data;
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.items)
          ? data.items
          : [];
        if (mounted) setVendors(list);
      } catch (e) {
        toast.error(
          e.response?.data?.message || "Network error while loading vendors."
        );
      } finally {
        if (mounted) setVendorsLoading(false);
      }
    };
    loadVendors();
    return () => {
      mounted = false;
    };
  }, [token]);

  return (
    <Formik
      initialValues={initialValues}
      validationSchema={InventorySchema}
      validateOnBlur
      validateOnChange={validateOnChange}
      onSubmit={onSubmit}
      enableReinitialize={enableReinitialize}
    >
      {({ isSubmitting, setFieldValue, setFieldError }) => (
        <Form className="addinventory-form">
          <div className="addinventory-layout">
            {/* LEFT SIDE */}
            <div className="form-left">
              <FormRow cols="two">
                <TextInput name="name" label="Name" />
                <SelectField name="vendorId" label="Vendor">
                  <option value="">
                    {vendorsLoading ? "Loading vendors..." : "Select vendor"}
                  </option>
                  {vendors.map((v) => {
                    const id = v._id;
                    const name = v.companyName || "Unnamed Vendor";
                    return (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    );
                  })}
                </SelectField>
              </FormRow>

              <FormRow>
                <TextInput
                  name="itemCode"
                  label="Item Code"
                  maxLength={5}
                  inputMode="numeric"
                  onChange={(e) => {
                    const onlyDigits = e.target.value.replace(/\D+/g, "").slice(0, 5);
                    setFieldValue("itemCode", onlyDigits);
                  }}
                  onBlur={async (e) => {
                    const v = (e.target.value || "").trim();
                    if (!/^\d{5}$/.test(v)) return;

                    const available = await checkItemCodeAvailable(v, token);
                    if (!available) {
                      setFieldError("itemCode", "Item code already exists");
                    }
                  }}
                />

                <TextInput name="category" label="Category" />

                <TextInput name="stockQuantity" label="Stock" inputMode="numeric" />
              </FormRow>

              <FormRow>
                <CurrencyInput name="wsPrice" label="Wholesale" />
                <CurrencyInput name="rtPrice" label="Retail" />
                <CurrencyInput name="costPrice" label="Cost" />
              </FormRow>

              <TextAreaInput name="description" label="Description" />

              <FormActions isSubmitting={isSubmitting} label={submitLabel} />
            </div>

            {/* RIGHT SIDE */}
            <div className="form-right">
              <div className="image-panel">
                <ImagePicker
                  name="imageFile"
                  label="Product Image"
                  existingUrl={existingImage}
                  placeholder="Click to upload image"
                />
              </div>
            </div>
          </div>
        </Form>
      )}
    </Formik>
  );
}