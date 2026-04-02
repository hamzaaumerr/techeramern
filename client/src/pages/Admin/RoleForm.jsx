import React from "react";
import { Formik, Form } from "formik";
import * as Yup from "yup";
import TextInput from "../../components/Form/TextInput.jsx";
import FormRow from "../../components/Form/FormRow.jsx";
import { FormActions } from "../../components/Form/FormActions.jsx";

const ALL_PERMISSIONS = {
  InventoryModule: "Inventory Module Access",
  AddInventory: "Add Inventory",
  EditInventory: "Edit Inventory",
  ViewInventory: "View Inventory",
  ViewItem: "View Item",
  VendorModule: "Vendor Module Access",
  AddVendor: "Add Vendor",
  EditVendor: "Edit Vendor",
  ViewVendors: "View Vendors",
  ViewVendor: "View Vendor",
  CreatePurchaseInvoice: "Create Purchase Invoice",
  ViewPurchaseInvoices: "Purchase Invoice List",
  ViewPurchaseInvoice: "View Purchase Invoice",
  CreateSaleInvoice: "Create Sale Invoice",
  ViewSaleInvoices: "Sale Invoice List",
  ViewSaleInvoice: "View Sale Invoice",
  RoleModule: "Role Module Access",
  AddRole: "Add Role",
  ViewRole: "View Role",
  EditRole: "Edit Role",
  AssignRole: "Assign Role",
  AdminDashboard: "Admin Dashboard Access",
};

export const RoleSchema = Yup.object({
  roleName: Yup.string().trim().min(2).max(50).required("Role name is required"),
  description: Yup.string().trim().max(200),
});

export default function RoleForm({
  initialValues,
  onSubmit,
  submitLabel = "Save Role",
  enableReinitialize = false,
}) {
  return (
    <Formik
      initialValues={initialValues}
      validationSchema={RoleSchema}
      onSubmit={onSubmit}
      enableReinitialize={enableReinitialize}
    >
      {({ isSubmitting, values, setFieldValue }) => (
        <Form className="addinventory-form">
          <FormRow cols="two">
            <TextInput name="roleName" label="Role Name" />

            <TextInput
              name="description"
              label="Role Description"
              placeholder="Optional"
            />
          </FormRow>

          <h4 style={{ marginTop: 20 }}>Permissions</h4>
          <div className="permissions-grid" style={{ marginBottom: 20 }}>
            {Object.entries(ALL_PERMISSIONS).map(([key, label]) => (
              <label key={key} className="perm-item">
                <input
                  type="checkbox"
                  checked={!!values.roleMap[key]}
                  onChange={() => {
                    setFieldValue("roleMap", {
                      ...values.roleMap,
                      [key]: !values.roleMap[key],
                    });
                  }}
                />
                {label}
              </label>
            ))}
          </div>
          <FormActions isSubmitting={isSubmitting} label={submitLabel} />
        </Form>
      )}
    </Formik>
  );
}